import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { Footer } from './components/Footer'
import { LeaderboardScreen } from './components/LeaderboardScreen'
import { QuestionScreen } from './components/QuestionScreen'
import { ResultScreen } from './components/ResultScreen'
import { SaveScoreForm, type Submission } from './components/SaveScoreForm'
import { StartScreen } from './components/StartScreen'
import questionsBank from './data/questions.json'
import { trackEvent } from './lib/analytics'
import type { LeaderboardTab } from './lib/leaderboard'
import { countCorrect } from './lib/scoring'
import { selectQuestions } from './lib/selectQuestions'
import { getBestScore, getRecentIds, pushRecentIds, updateBestScore } from './lib/storage'
import { isLeaderboardEnabled } from './lib/supabase'
import { currentQuestion, initialState, quizReducer } from './state/quizReducer'
import type { Question } from './types/quiz'

interface Props {
  bank?: Question[]
}

export default function App({ bank = questionsBank as Question[] }: Props) {
  const [state, dispatch] = useReducer(quizReducer, initialState)
  const [record, setRecord] = useState({ best: 0, isNew: false })
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [leaderboardEnabled] = useState(isLeaderboardEnabled)

  // Identifica a partida atual. Respostas assíncronas do ranking que chegam depois que o
  // jogador começou outra partida (ou voltou ao início) são descartadas.
  const [matchId, setMatchId] = useState(0)
  const matchIdRef = useRef(0)
  const nextMatch = useCallback(() => {
    matchIdRef.current += 1
    setMatchId(matchIdRef.current)
    setSubmission(null)
  }, [])

  const newMatch = useCallback(() => selectQuestions(bank, { recentIds: getRecentIds() }), [bank])

  const start = useCallback(() => {
    nextMatch()
    trackEvent('quiz_start')
    dispatch({ type: 'START', questions: newMatch() })
  }, [newMatch, nextMatch])

  const restart = useCallback(() => {
    nextMatch()
    trackEvent('play_again')
    trackEvent('quiz_start')
    dispatch({ type: 'RESTART', questions: newMatch() })
  }, [newMatch, nextMatch])

  const home = useCallback(() => {
    nextMatch()
    dispatch({ type: 'HOME' })
  }, [nextMatch])

  const question = currentQuestion(state)

  const onAnswer = useCallback(
    (answer: boolean, timeRemaining: number) => dispatch({ type: 'ANSWER', answer, timeRemaining }),
    [],
  )
  const onTimeout = useCallback(() => dispatch({ type: 'TIMEOUT' }), [])

  // question_answered sai das respostas que o reducer de fato registrou: se o tempo acaba
  // no mesmo instante de um clique, o reducer ignora a segunda ação e o evento sai uma vez só.
  const trackedAnswers = useRef(0)
  useEffect(() => {
    if (state.answers.length < trackedAnswers.current) trackedAnswers.current = 0 // nova partida
    for (; trackedAnswers.current < state.answers.length; trackedAnswers.current++) {
      const a = state.answers[trackedAnswers.current]
      const q = state.questions.find((x) => x.id === a.questionId)
      if (!q) continue
      trackEvent('question_answered', {
        questionId: q.id,
        level: q.level,
        correct: a.correct,
        timedOut: a.userAnswer === null,
      })
    }
  }, [state.answers, state.questions])

  const onLearnMore = useCallback(
    (questionId: string) => trackEvent('learn_more_click', { questionId }),
    [],
  )
  const onTabView = useCallback(
    (tab: LeaderboardTab) => trackEvent('leaderboard_view', { tab }),
    [],
  )

  const onNext = useCallback(() => {
    const isLast = state.currentIndex + 1 >= state.questions.length
    if (state.screen === 'feedback' && isLast) {
      // Fim da partida: persistir recorde e perguntas vistas antes de mostrar o resultado.
      const previousBest = getBestScore()
      const isNew = updateBestScore(state.score)
      setRecord({ best: Math.max(previousBest, state.score), isNew })
      pushRecentIds(state.questions.map((q) => q.id))
      trackEvent('quiz_complete', { score: state.score, correctCount: countCorrect(state.answers) })
    }
    dispatch({ type: 'NEXT' })
  }, [state.answers, state.currentIndex, state.questions, state.score, state.screen])

  const showLeaderboard = useCallback(() => dispatch({ type: 'SHOW_LEADERBOARD' }), [])

  const onSubmitted = useCallback((forMatch: number, score: number, s: Submission) => {
    if (forMatch !== matchIdRef.current) return // envio de uma partida que já acabou
    setSubmission(s)
    trackEvent('score_submitted', { score, rank: s.rank })
    dispatch({ type: 'SCORE_SUBMITTED', entryId: s.entryId })
  }, [])

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pt-6 sm:pt-12">
      <main className="flex-1">
        {state.screen === 'idle' && (
          <StartScreen
            onStart={start}
            onShowLeaderboard={leaderboardEnabled ? showLeaderboard : undefined}
          />
        )}

        {(state.screen === 'question' || state.screen === 'feedback') && question && (
          <QuestionScreen
            key={question.id}
            question={question}
            index={state.currentIndex}
            total={state.questions.length}
            score={state.score}
            answer={state.screen === 'feedback' ? state.answers[state.currentIndex] : undefined}
            onAnswer={onAnswer}
            onTimeout={onTimeout}
            onNext={onNext}
            onLearnMore={onLearnMore}
          />
        )}

        {state.screen === 'result' && (
          <ResultScreen
            questions={state.questions}
            answers={state.answers}
            score={state.score}
            bestScore={record.best}
            isNewRecord={record.isNew}
            onRestart={restart}
            onHome={home}
            onShowLeaderboard={leaderboardEnabled ? showLeaderboard : undefined}
            saveScoreSlot={
              leaderboardEnabled ? (
                <SaveScoreForm
                  score={state.score}
                  correctCount={countCorrect(state.answers)}
                  submission={submission}
                  onSubmitted={(s) => onSubmitted(matchId, state.score, s)}
                  onShowLeaderboard={showLeaderboard}
                />
              ) : null
            }
          />
        )}

        {state.screen === 'leaderboard' && (
          <LeaderboardScreen
            highlightId={state.submittedEntryId}
            onBack={() => dispatch({ type: 'BACK' })}
            onTabView={onTabView}
          />
        )}
      </main>
      <Footer />
    </div>
  )
}

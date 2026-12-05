import { useCallback, useReducer, useState } from 'react'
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

  const newMatch = useCallback(() => selectQuestions(bank, { recentIds: getRecentIds() }), [bank])

  const start = useCallback(() => {
    setSubmission(null)
    trackEvent('quiz_start')
    dispatch({ type: 'START', questions: newMatch() })
  }, [newMatch])

  const restart = useCallback(() => {
    setSubmission(null)
    trackEvent('play_again')
    trackEvent('quiz_start')
    dispatch({ type: 'RESTART', questions: newMatch() })
  }, [newMatch])

  const home = useCallback(() => {
    setSubmission(null)
    dispatch({ type: 'HOME' })
  }, [])

  const question = currentQuestion(state)

  const onAnswer = useCallback(
    (answer: boolean, timeRemaining: number) => {
      if (state.screen !== 'question' || !question) return
      trackEvent('question_answered', {
        questionId: question.id,
        level: question.level,
        correct: answer === question.answer,
        timedOut: false,
      })
      dispatch({ type: 'ANSWER', answer, timeRemaining })
    },
    [question, state.screen],
  )

  const onTimeout = useCallback(() => {
    if (state.screen !== 'question' || !question) return
    trackEvent('question_answered', {
      questionId: question.id,
      level: question.level,
      correct: false,
      timedOut: true,
    })
    dispatch({ type: 'TIMEOUT' })
  }, [question, state.screen])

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

  const onSubmitted = useCallback(
    (s: Submission) => {
      setSubmission(s)
      trackEvent('score_submitted', { score: state.score, rank: s.rank })
      dispatch({ type: 'SCORE_SUBMITTED', entryId: s.entryId })
    },
    [state.score],
  )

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
                  onSubmitted={onSubmitted}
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

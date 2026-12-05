import { useCallback, useReducer, useState } from 'react'
import { Footer } from './components/Footer'
import { QuestionScreen } from './components/QuestionScreen'
import { ResultScreen } from './components/ResultScreen'
import { StartScreen } from './components/StartScreen'
import questionsBank from './data/questions.json'
import { selectQuestions } from './lib/selectQuestions'
import { getBestScore, getRecentIds, pushRecentIds, updateBestScore } from './lib/storage'
import { currentQuestion, initialState, quizReducer } from './state/quizReducer'
import type { Question } from './types/quiz'

interface Props {
  bank?: Question[]
}

export default function App({ bank = questionsBank as Question[] }: Props) {
  const [state, dispatch] = useReducer(quizReducer, initialState)
  const [record, setRecord] = useState({ best: 0, isNew: false })

  const newMatch = useCallback(() => selectQuestions(bank, { recentIds: getRecentIds() }), [bank])

  const start = useCallback(() => dispatch({ type: 'START', questions: newMatch() }), [newMatch])
  const restart = useCallback(
    () => dispatch({ type: 'RESTART', questions: newMatch() }),
    [newMatch],
  )

  const onAnswer = useCallback(
    (answer: boolean, timeRemaining: number) => dispatch({ type: 'ANSWER', answer, timeRemaining }),
    [],
  )
  const onTimeout = useCallback(() => dispatch({ type: 'TIMEOUT' }), [])

  const onNext = useCallback(() => {
    const isLast = state.currentIndex + 1 >= state.questions.length
    if (state.screen === 'feedback' && isLast) {
      // Fim da partida: persistir recorde e perguntas vistas antes de mostrar o resultado.
      const previousBest = getBestScore()
      const isNew = updateBestScore(state.score)
      setRecord({ best: Math.max(previousBest, state.score), isNew })
      pushRecentIds(state.questions.map((q) => q.id))
    }
    dispatch({ type: 'NEXT' })
  }, [state.currentIndex, state.questions, state.score, state.screen])

  const question = currentQuestion(state)

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pt-6 sm:pt-12">
      <main className="flex-1">
        {state.screen === 'idle' && <StartScreen onStart={start} />}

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
            onHome={() => dispatch({ type: 'HOME' })}
          />
        )}
      </main>
      <Footer />
    </div>
  )
}

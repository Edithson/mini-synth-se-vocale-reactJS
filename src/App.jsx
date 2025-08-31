import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import SyntheseVocale from './components/SyntheseVocale.jsx'


function App() {
  const [questionText, setQuestionText] = useState("Bonjour les enfants, êtes-vous prêts pour le quiz ? Commençon le jeux.")

  return (
    <>
      <SyntheseVocale questionText={questionText}/>
    </>
  )
}

export default App

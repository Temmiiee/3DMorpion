import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Board from './Board.jsx'
import { INITIAL_CAMERA } from './cubeProjection.js'
import { chooseBotMove, other, play, positionName, startGame } from './game.js'

const defaults = { rule: 'normal', opponent: 'local', human: 'X', difficulty: 'tactical' }
const difficultyNames = { easy: 'Facile', tactical: 'Intermédiaire', advanced: 'Difficile' }
const toss = () => Math.random() < 0.5 ? 'X' : 'O'

export default function App() {
  const [game, setGame] = useState(() => startGame(defaults, toss()))
  const [settings, setSettings] = useState(defaults)
  const [selected, setSelected] = useState(null)
  const [cube, setCube] = useState(true)
  const [camera, setCamera] = useState(INITIAL_CAMERA)
  const [reversed, setReversed] = useState(false)
  const turnStatus = useRef(null)
  const focusNewRound = useRef(false)
  const botTurn = game.opponent === 'bot' && game.turn !== game.human && !game.result

  useEffect(() => {
    if (!botTurn) return
    const timer = setTimeout(() => {
      const move = chooseBotMove(game, Math.random, game.difficulty)
      setGame(current => current === game ? play(current, move) : current)
    }, 350)
    return () => clearTimeout(timer)
  }, [game, botTurn])

  useLayoutEffect(() => {
    if (!focusNewRound.current) return
    focusNewRound.current = false
    turnStatus.current?.focus()
  }, [game.round])

  function startRound(event) {
    event.preventDefault()
    const result = toss()
    const human = settings.opponent === 'bot' && settings.human === 'random' ? toss() : settings.human
    const sameSeries = game.rule === settings.rule && game.opponent === settings.opponent
      && (settings.opponent === 'local' || (game.human === human && game.difficulty === settings.difficulty))
    focusNewRound.current = true
    setGame(startGame({ ...settings, human }, result, sameSeries ? game.scores : undefined, game.round + 1))
    setSelected(null)
  }

  function confirm() {
    if (selected === null || botTurn || game.result) return
    setGame(current => current === game ? play(current, selected) : current)
    setSelected(null)
  }

  function select(index) {
    if (index === selected) confirm()
    else setSelected(index)
  }

  function update(event) {
    setSettings(current => ({ ...current, [event.target.name]: event.target.value }))
  }

  const player = symbol => game.opponent === 'local' ? `Joueur ${symbol}`
    : (symbol === game.human ? `Vous (${symbol})` : `Ordinateur (${symbol})`)
  const status = game.result === 'draw' ? 'Match nul'
    : game.result ? `Victoire · ${player(game.result)}`
      : botTurn ? `L’ordinateur joue (${game.turn})` : `Au tour de ${player(game.turn)}`

  return (
    <>
      <a className="skip" href="#jeu">Aller au plateau</a>
      <header className="masthead">
        <div className="shell">
          <div className="title"><span className="logo" aria-hidden="true">✣</span><h1>Morpion<span>3D</span></h1></div>
          <p>Trois étages. À vous de trouver l’alignement.</p>
        </div>
      </header>
      <main className="shell layout" id="jeu" tabIndex={-1}>
        <section className="panel board-panel" aria-labelledby="board-title" onKeyDown={event => {
          if (event.key === 'Escape' && selected !== null) {
            event.preventDefault()
            setSelected(null)
          }
        }}>
          <div className="board-head">
            <div><h2 id="board-title">Plateau de jeu</h2><p className="mono">3 × 3 × 3 <span aria-hidden="true">/</span> {game.moves} sur 27 cases</p></div>
            <div className="views" role="group" aria-label="Vue du plateau">
              <button type="button" aria-pressed={cube} onClick={() => setCube(true)}>Cube 3D</button>
              <button type="button" aria-pressed={!cube} onClick={() => setCube(false)}>Étages</button>
            </div>
          </div>
          <div className={`turn${game.result ? ' turn-finished' : ''}`} role="status" aria-atomic="true" tabIndex={-1} ref={turnStatus}>
            <strong>{status}</strong>
            {game.lines.length > 0 && <p>{game.rule === 'misere' ? `${player(game.turn)} a formé` : 'Coup final avec'} {game.lines.length} {game.lines.length === 1 ? 'alignement' : 'alignements'}.</p>}
            {game.last !== null && <p>Dernier coup · {game.board[game.last]}, {positionName(game.last)}.</p>}
            {game.last === null && <p>Tirage · {game.toss} remporte le tirage. {game.center} occupe le centre, {other(game.center)} joue en premier.</p>}
          </div>
          {game.lines.length > 0 && <details className="result-lines">
            <summary>Coordonnées des alignements</summary>
            <ul>{game.lines.map(line => <li key={line.join('-')}>
              {line.map(positionName).join(' → ')}
            </li>)}</ul>
          </details>}
          <p className="board-instructions">
            {cube ? 'Glissez pour tourner le cube. Choisissez un niveau, puis une face.' : 'Choisissez une case sur l’un des trois niveaux.'}
            {' '}Activez deux fois la même case ou utilisez « Valider le coup ».
          </p>
          <Board game={game} cube={cube} camera={camera} onCameraChange={setCamera} reversed={reversed} locked={botTurn || Boolean(game.result)}
            selected={selected} onSelect={select} />
          <div className="board-actions">
            <button type="button" className="secondary" onClick={() => {
              if (cube) setCamera(current => ({ ...current, yaw: current.yaw + Math.PI / 2 }))
              else setReversed(value => !value)
            }}>Pivoter la vue</button>
            <button type="button" className="primary" aria-disabled={selected === null} onClick={confirm}>Valider le coup</button>
            <button type="button" className="secondary" aria-disabled={selected === null}
              onClick={() => setSelected(null)}>Annuler</button>
          </div>
          <p className="board-note" role="status" aria-atomic="true">{selected !== null
            ? `Case choisie · ${positionName(selected)}.` : ''}</p>
          <details className="keys"><summary>Jouer au clavier</summary>
            <p>Tab rejoint le plateau. Les flèches suivent les lignes et les colonnes, même quand le cube pivote. Pour changer de niveau, utilisez les boutons Niveau 1 à 3, Maj + ↑ / ↓ ou Page précédente / suivante. Entrée ou Espace sélectionne puis valide. Échap annule la sélection.</p>
          </details>
        </section>

        <aside className="side" aria-label="Partie et réglages">
          <section className="panel match" aria-labelledby="match-title">
            <div className="eyeline"><h2 id="match-title">Scores</h2><span className="mono">{game.rule === 'misere' ? 'Misère' : 'Classique'}{game.opponent === 'bot' && ` · ${difficultyNames[game.difficulty]}`}</span></div>
            <dl className="scoreboard">
              {['X', 'O'].map(symbol => <div key={symbol} className={`mark-${symbol}`}>
                <dt>{player(symbol)}</dt><dd>{game.scores[symbol]}</dd>
              </div>)}
              <div><dt>Nuls</dt><dd>{game.scores.draw}</dd></div>
            </dl>
            <button type="button" className="text-button" onClick={() => setGame(current => ({
              ...current, scores: { X: 0, O: 0, draw: 0 }
            }))}>Remettre les scores à zéro</button>
          </section>

          <form className="panel setup" onSubmit={startRound} aria-labelledby="setup-title">
            <h2 id="setup-title">Nouvelle manche</h2>
            <div className="field"><label htmlFor="opponent">Adversaire</label>
              <select id="opponent" name="opponent" value={settings.opponent} onChange={update}>
                <option value="local">Deux joueurs en local</option><option value="bot">Ordinateur</option>
              </select>
            </div>
            <div className="field"><label htmlFor="rule">Règle</label>
              <select id="rule" name="rule" value={settings.rule} onChange={update}>
                <option value="normal">Classique</option><option value="misere">Misère</option>
              </select>
            </div>
            {settings.opponent === 'bot' && <>
              <div className="field"><label htmlFor="difficulty">Difficulté</label>
                <select id="difficulty" name="difficulty" value={settings.difficulty} onChange={update}>
                  {Object.entries(difficultyNames).map(([value, name]) =>
                    <option key={value} value={value}>{name}</option>
                  )}
                </select>
              </div>
              <div className="field"><label htmlFor="human">Votre symbole</label>
                <select id="human" name="human" value={settings.human} onChange={update}>
                  <option>X</option><option>O</option><option value="random">Au hasard</option>
                </select>
              </div>
            </>}
            <p>{settings.rule === 'misere'
              ? 'Le premier à aligner trois de ses pions perd. Le centre revient à l’adversaire du gagnant du tirage.'
              : 'Alignez trois pions pour gagner, sur un étage ou à travers le cube. Le gagnant du tirage prend le centre.'}</p>
            <button className="primary" type="submit">Lancer une manche</button>
          </form>
        </aside>
      </main>
      <footer className="shell">Inspiré de la <a href="https://www.youtube.com/watch?v=mobgug1O-SU">vidéo de Hydrios sur le morpion</a>.</footer>
    </>
  )
}

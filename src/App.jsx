import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import hexagrams from './data/hexagrams.json'
import presetQuestions from './data/preset-questions.json'
import { changeHexagramId, drawChangingLine } from './changingHexagram.js'
import userGuideMarkdown from '../使用指南.md?raw'
import lineQrCode from './assets/Line.jpg'
import facebookQrCode from './assets/Facebook.jpg'
import logoImage from './assets/SEL-Change_Logo.jpg'
import selSlideImage from './assets/SEL-Change_Slide.jpg'
import untieTheKnotImage from './assets/untie_the_knot.png'
import untieKnotImage from './assets/untie_knot.jpg'
import changingHexagramGuideImage from './assets/changing-hexagram-guide.png'
import cardSetImage from './assets/SEL-Change-Card-Set.jpg'
import aiSoftskillImage1 from './assets/AI_softskill1.jpg'
import aiSoftskillImage2 from './assets/AI_softskill2.jpg'
import earthTrigram from './assets/地.png'
import heavenTrigram from './assets/天.png'
import mountainTrigram from './assets/山.png'
import waterTrigram from './assets/水.png'
import lakeTrigram from './assets/澤.png'
import fireTrigram from './assets/火.png'
import thunderTrigram from './assets/雷.png'
import windTrigram from './assets/風.png'
import './App.css'

const STORAGE_KEY = 'iching-learning-journals-v1'
const AUDIENCE_OPTIONS = [
  { value: 'adult', label: '成人' },
  { value: 'kid', label: '國中／國小' },
]

const EMOTIONS = [
  { name: '憤怒', emoji: '🤬' },
  { name: '煩躁', emoji: '😤' },
  { name: '生氣', emoji: '😠' },
  { name: '緊張', emoji: '😬' },
  { name: '焦慮', emoji: '😰' },
  { name: '不安', emoji: '😥' },
  { name: '擔心', emoji: '😟' },
  { name: '害怕', emoji: '😨' },
  { name: '沮喪', emoji: '😞' },
  { name: '難過', emoji: '😢' },
  { name: '委屈', emoji: '🥺' },
  { name: '困惑', emoji: '😕' },
  { name: '絕望', emoji: '😩' },
  { name: '沈重', emoji: '😔' },
  { name: '孤單', emoji: '😶' },
  { name: '疲倦', emoji: '😴' },
];

const LINE_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']
const STEPS = ['基本資料', '設定問題', '卜卦前解方', '擲骰起卦', '卦象結果', '觀象反思', 'AI解卦與行動', '預覽與匯出']
const DIE_PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
const TRIGRAMS = {
  '111': { name: '天', image: heavenTrigram },
  '000': { name: '地', image: earthTrigram },
  '001': { name: '雷', image: thunderTrigram },
  '010': { name: '水', image: waterTrigram },
  '011': { name: '澤', image: lakeTrigram },
  '100': { name: '山', image: mountainTrigram },
  '101': { name: '火', image: fireTrigram },
  '110': { name: '風', image: windTrigram },
}
const SEL_CAPABILITIES = [
  { name: '自我覺察', english: 'Self-Awareness', description: '認識自己的情緒、價值、動機、優勢與限制。' },
  { name: '自我管理', english: 'Self-Management', description: '調節情緒、衝動與行動，不讓情緒直接控制自己。' },
  { name: '社會覺察', english: 'Social Awareness', description: '理解他人的觀點、情緒與處境，具備同理心與換位思考。' },
  { name: '人際關係技巧', english: 'Relationship Skills', description: '溝通、合作、協商、處理衝突與建立信任。' },
  { name: '負責任的決策', english: 'Responsible Decision-Making', description: '整合自我、他人與情境，評估後果，作出兼顧長期影響的選擇。' },
]

const [userGuideIntro, ...userGuideSectionBlocks] = userGuideMarkdown.trim().split(/\r?\n(?=## )/)
const USER_GUIDE_INTRO = userGuideIntro.split(/\r?\n/).filter((line) => !line.startsWith('# ')).join(' ').trim()
const USER_GUIDE_SECTIONS = userGuideSectionBlocks.map((block) => {
  const [title, ...lines] = block.replace(/^## /, '').split(/\r?\n/)
  return { title, items: lines.filter((line) => /^\d+\. /.test(line)).map((line) => line.replace(/^\d+\. /, '')) }
})

const clean = (value) => value.trim()
const buildAiReflectionPrompt = ({ question, originalName, pairName, changingName }) => `你是一位熟悉《易經》哲學、決策思維與社會情緒學習（SEL）的智慧引導者。

請根據以下資訊，回應使用者的問題, 回答總長度請控制在 350–400 字內，最多不得超過 400 字。請精簡、避免重複。

### 【本次大哉問】

${question}

### 【本卦】

${originalName}

### 【綜卦/錯卦】

${pairName}${changingName ? `

### 【變卦】

${changingName}` : ''}

請以「本卦」作為主要分析依據，運用本卦的核心思想回應使用者的「本次大哉問」。

你的目的不是替使用者預測命運或直接給出唯一答案，而是運用《易經》的智慧，幫助使用者：

* 看清目前的處境；
* 察覺自己可能忽略的因素；
* 從不同角度重新理解問題；
* 思考可能的選擇及其後果；
* 找到可以採取的下一步行動。

如有助於深化理解，可以適度運用「綜卦/錯卦」${changingName ? '與「變卦」' : ''}，提供與本卦不同、相反或互補的觀點，但分析的核心仍應以「本卦」為主。${changingName ? '\n\n請參考變卦及變爻，探索情境可能的變化與可以調整的行動；變卦不代表未來必然發生。' : ''}

接著，請將你的分析連結至以下 SEL 五大核心能力：

### 1. 自我覺察

這個卦象提醒使用者需要察覺哪些情緒、想法、價值觀、優勢、限制或內在需求？

### 2. 自我管理

面對目前的情境，使用者應如何管理自己的情緒、衝動、壓力、目標與行動？

### 3. 社會覺察

使用者需要理解哪些他人的立場、感受、需求、環境因素或更大的情境？

### 4. 人際關係技巧

這個情境中，使用者可以如何改善溝通、合作、傾聽、表達、協商或處理衝突？

### 5. 負責任的決定

綜合本卦的智慧與上述反思，使用者在做決定時應考慮哪些選項、後果、責任、價值與長期影響？

### 【最後請提供】

以簡潔而具有啟發性的方式整理：

**易經給我的提醒：**
用 2–3 句話說明本卦對「本次大哉問」最重要的啟示。

**SEL 五力反思：**
僅選出最相關的 2–3 項 SEL 能力，各用 1或2班級文化成長句說明。

**我可以採取的下一步：**
提出 1–3 個具體、可實行的行動建議。

回答應具有啟發性、反思性與行動導向，避免宿命式、絕對化或過度肯定的預測語言。`
const nowLocal = () => {
  const date = new Date()
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
const formatDate = (value) => value ? new Intl.DateTimeFormat('zh-TW', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value)) : '尚未填寫'
const makeId = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`
const getObservationReflection = (journal) => {
  if (typeof journal.observationReflection === 'string') return journal.observationReflection
  return (journal.reflections || []).map((item) => [
    item.interpretation && `解釋：${item.interpretation}`,
    item.feeling && `感受：${item.feeling}`,
    item.need && `需要：${item.need}`,
    item.insight && `啟發：${item.insight}`,
  ].filter(Boolean).join('\n')).filter(Boolean).join('\n\n')
}
const getAudience = (journal) => journal?.audience === 'kid' ? 'kid' : 'adult'
const getAudienceFields = (data, audience) => {
  if (!data) return {}
  const isKid = audience === 'kid'
  return {
    judgement1: isKid ? data.kidJudgement1 : data.judgement1,
    judgement2: isKid ? data.kidJudgement2 : data.judgement2,
    sel1: isKid ? data.kidSel1 : data.sel1,
    sel2: isKid ? data.kidSel2 : data.sel2,
  }
}
const createJournal = (audience = 'adult') => {
  const created = new Date().toISOString()
  return {
    journalId: makeId(), schemaVersion: '1.0', hexagramDataVersion: 'Hexagram.xlsx',
    createdAt: created, updatedAt: created, activityAt: nowLocal(), status: 'draft',
    audience, mode: 'individual', groupName: '', members: [], questionType: 'preset', questionSet: 'teachers', questionText: '', emotions: [],
    preSolutions: [''], dice: [], changingHexagram: null, reflections: [], observationReflection: '', sharedInterpretation: '', jointSolution: '',
    nextAction: '', nextActionSummary: '', selReflection: '', selTags: [],
  }
}

function getCalculation(dice) {
  if (dice.length !== 6 || dice.some((value) => !Number.isInteger(value) || value < 1 || value > 6)) return null
  const bits = dice.map((value) => value % 2 ? '1' : '0')
  const originalId = [...bits].reverse().join('')
  const reversedId = [...originalId].reverse().join('')
  const pairTitle = reversedId === originalId ? '錯卦' : '綜卦'
  const comprehensiveId = reversedId === originalId
    ? [...originalId].map((bit) => bit === '1' ? '0' : '1').join('')
    : reversedId
  return {
    originalId, comprehensiveId, pairTitle,
    original: hexagrams.find((item) => item.id === originalId),
    comprehensive: hexagrams.find((item) => item.id === comprehensiveId),
  }
}

function getChangingResult(calculation, selection) {
  if (!selection || !calculation || selection.originalId !== calculation.originalId) return null
  if (!/^[01]{6}$/.test(calculation.originalId) || !Number.isInteger(selection.line) || selection.line < 1 || selection.line > 6) {
    return { error: '已儲存的變爻資料無效，請重新產生變卦。' }
  }
  const id = changeHexagramId(calculation.originalId, selection.line)
  const data = hexagrams.find((item) => item.id === id)
  if (!data) return { error: `找不到變卦 ID ${id} 的資料，請檢查卦象資料。` }
  return { id, data, line: selection.line, originalBit: calculation.originalId[6 - selection.line] }
}

function HexagramLines({ id, partialDice = [], labelled = false, changingLine = null }) {
  const items = Array.from({ length: 6 }, (_, index) => {
    const lineNo = 6 - index
    const bit = id
      ? id[index]
      : partialDice[lineNo - 1] === undefined
        ? undefined
        : partialDice[lineNo - 1] % 2 ? '1' : '0'
    return { bit, lineNo, name: LINE_NAMES[lineNo - 1] }
  })
  return <div className={`hexagram-lines ${labelled ? 'is-labelled' : ''}`} aria-label={id ? `卦象 ${id}` : '目前累積卦象'}>
    {items.map(({ bit, lineNo, name }) => (
      <div className={`line-row ${lineNo === changingLine ? 'is-changing' : ''}`} key={lineNo}>
        {labelled && <span>{name}</span>}
        <div className={`yao ${bit === '0' ? 'yin' : bit === '1' ? 'yang' : 'empty'}`} aria-label={bit ? `${name}：${bit === '1' ? '陽' : '陰'}${lineNo === changingLine ? '（變爻）' : ''}` : `${name}：尚未擲骰`}>
          <i /><i />
        </div>
      </div>
    ))}
  </div>
}

function DiceFace({ value, compact = false }) {
  const pips = DIE_PIPS[value] || []
  return <span className={`dice-face ${compact ? 'compact' : ''}`} aria-label={`${value} 點骰子`}>
    {Array.from({ length: 9 }, (_, index) => <i className={pips.includes(index) ? 'pip' : ''} key={index} />)}
  </span>
}

function TrigramImages({ id, hexagram }) {
  const trigrams = [TRIGRAMS[id?.slice(0, 3)], TRIGRAMS[id?.slice(3, 6)]].filter(Boolean)
  if (trigrams.length !== 2) return null
  return <div className="trigram-images" aria-label={`${hexagram}的上下三爻`}>
    {trigrams.map((trigram, index) => <img key={`${trigram.name}-${index}`} src={trigram.image} alt={`${index === 0 ? '上' : '下'}卦：${trigram.name}`} />)}
  </div>
}

function AudienceSelector({ audience, onChange, className = '' }) {
  const currentAudience = getAudience({ audience })
  return <div className={`audience-selector ${className}`} role="group" aria-label="金句版本">
    <span className="audience-label">金句版本</span>
    <div className="audience-options">
      {AUDIENCE_OPTIONS.map((option) => <button key={option.value} className={currentAudience === option.value ? 'active' : ''} type="button" aria-pressed={currentAudience === option.value} onClick={() => onChange(option.value)}>{option.label}</button>)}
    </div>
  </div>
}

function Card({ title, data, id, audience }) {
  const [back, setBack] = useState(false)
  const [expanded, setExpanded] = useState(false)
  if (!data) return <div className="notice error">找不到卦象資料，請返回檢查骰子結果。</div>
  const { judgement1, judgement2, sel1, sel2 } = getAudienceFields(data, audience)
  const selTags = [...new Set([sel1, sel2].filter(Boolean))]
  return <article className={`hex-card ${back ? 'is-back' : ''}`}>
    <div className="card-topline"><span>{title}</span><span>第 {data.seq} 卦</span></div>
    {back ? <div className="card-content">
      <p className="card-title">{data.hexagram}</p>
      <p className="quote">「{judgement1}」<br />「{judgement2}」</p>
      <div className="tag-list">{selTags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
      <button className="text-button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>{expanded ? '收起大象辭' : '展開大象辭'}</button>
      {expanded && <p className="commentary">{data.commentary}</p>}
    </div> : <div className="card-content card-front">
      <p className="card-title">{data.hexagram}</p>
      <HexagramLines id={id} />
      <TrigramImages id={id} hexagram={data.hexagram} />
      <p className="image-text">{data.imagetext}</p>
    </div>}
    <button className="secondary full-width" onClick={() => setBack(!back)}>{back ? '返回牌面' : '查看牌背'}</button>
  </article>
}

function BasicStep({ journal, update }) {
  const memberText = journal.members.filter(clean).join('、')
  return <section className="step-section">
    <div className="eyebrow">第 1 步，共 8 步：由這次活動開始</div><h2>建立學習日誌</h2>
    <p className="helper">資料僅儲存在此瀏覽器。共用裝置使用後，請記得匯出或清除資料。</p>
    <fieldset className="choice-group"><legend>活動模式</legend>
      <label><input type="radio" checked={journal.mode === 'individual'} onChange={() => update({ mode: 'individual', members: [] })} /> 個人學習</label>
      <label><input type="radio" checked={journal.mode === 'group'} onChange={() => update({ mode: 'group' })} /> 小組學習</label>
    </fieldset>
    <div className="form-grid">
      <label>活動日期與時間<input type="datetime-local" value={journal.activityAt} onChange={(event) => update({ activityAt: event.target.value })} /></label>
      {journal.mode === 'group' && <label>組別名稱<input value={journal.groupName} placeholder="例如：第三組" onChange={(event) => update({ groupName: event.target.value })} /></label>}
    </div>
    {journal.mode === 'group' && <div className="member-editor"><div><h3>成員</h3><p className="helper">可選填；請在同一欄輸入所有成員。</p></div>
      <input value={memberText} placeholder="例如：王小明、李小華、陳小美" aria-label="成員" onChange={(event) => update({ members: clean(event.target.value) ? [event.target.value] : [] })} />
    </div>}
  </section>
}

function QuestionStep({ journal, update }) {
  const selectedQuestionSet = presetQuestions.find((set) => set.id === journal.questionSet) || presetQuestions[0]
  const [isQuestionPickerOpen, setIsQuestionPickerOpen] = useState(false)
  const questionPickerButtonRef = useRef(null)

  const closeQuestionPicker = () => {
    setIsQuestionPickerOpen(false)
    window.setTimeout(() => questionPickerButtonRef.current?.focus(), 0)
  }

  const selectQuestion = (question) => {
    update({ questionText: question })
    closeQuestionPicker()
  }

  return <section className="step-section"><div className="eyebrow">第 2 步，共 8 步：設定問題</div><h2>今天想一起探索什麼？</h2>
    <fieldset className="choice-group"><legend>問題來源</legend>
      <label><input type="radio" checked={journal.questionType === 'preset'} onChange={() => update({ questionType: 'preset', questionText: '' })} /> 選擇大哉問</label>
      <label><input type="radio" checked={journal.questionType === 'custom'} onChange={() => update({ questionType: 'custom', questionText: '' })} /> 自訂問題</label>
    </fieldset>
    {journal.questionType === 'preset' ? <div className="stack-fields"><label>大哉問題組<select value={selectedQuestionSet?.id || ''} onChange={(event) => { setIsQuestionPickerOpen(false); update({ questionSet: event.target.value, questionText: '' }) }}>{presetQuestions.map((set) => <option key={set.id} value={set.id}>{set.label}</option>)}</select></label><div className="question-picker-field" role="group" aria-labelledby="question-picker-label"><span id="question-picker-label">大哉問</span><button ref={questionPickerButtonRef} className="secondary question-picker-button" type="button" aria-haspopup="dialog" onClick={() => setIsQuestionPickerOpen(true)}>選擇題目</button></div><CurrentQuestion question={journal.questionText} label="已選大哉問" /></div> : <label>自訂問題<textarea value={journal.questionText} rows="5" placeholder="寫下你們要探索的問題..." onChange={(event) => update({ questionText: event.target.value })} /></label>}
    {!clean(journal.questionText) && <p className="field-hint">請先設定一項非空白問題，才能進入下一步。</p>}
    {clean(journal.questionText) && <EmotionPicker emotions={journal.emotions || []} onConfirm={(emotions) => update({ emotions })} />}
    {isQuestionPickerOpen && <QuestionPickerDialog questionSet={selectedQuestionSet} onClose={closeQuestionPicker} onSelect={selectQuestion} />}
  </section>
}

function EmotionPicker({ emotions, onConfirm }) {
  const [selected, setSelected] = useState(emotions)
  const hasChanges = selected.length !== emotions.length || selected.some((emotion, index) => emotion !== emotions[index])

  const toggleEmotion = (name) => {
    setSelected((current) => current.includes(name)
      ? current.filter((emotion) => emotion !== name)
      : current.length < 2 ? [...current, name] : current)
  }

  return <section className="emotion-picker" aria-labelledby="emotion-picker-title">
    <div className="emotion-picker-heading"><h3 id="emotion-picker-title">想到目前想解決的問題，你現在最明顯的感受是什麼？</h3><p>可選擇最多兩種感受，以反映混合情緒。</p></div>
    <div className="emotion-grid" role="group" aria-labelledby="emotion-picker-title">
      {EMOTIONS.map(({ name, emoji }) => <button key={name} type="button" className={selected.includes(name) ? 'selected' : ''} aria-pressed={selected.includes(name)} disabled={selected.length === 2 && !selected.includes(name)} onClick={() => toggleEmotion(name)}><span aria-hidden="true">{emoji}</span> {name}</button>)}
    </div>
    <button className="primary emotion-confirm" type="button" disabled={!hasChanges} onClick={() => onConfirm(selected)}>確認選擇的情緒 →</button>
    <label className="emotion-result">你選擇的情緒：<input type="text" readOnly value={emotions.join('、')} placeholder="尚未選擇" /></label>
    {hasChanges && <p className="field-hint">請點選「確認選擇的情緒」儲存變更。</p>}
  </section>
}

function QuestionPickerDialog({ questionSet, onClose, onSelect }) {
  const closeButtonRef = useRef(null)

  useEffect(() => {
    closeButtonRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return <div className="question-picker-dialog-backdrop no-print" role="presentation" onMouseDown={onClose}>
    <section className="question-picker-dialog" role="dialog" aria-modal="true" aria-labelledby="question-picker-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
      <header className="question-picker-dialog-header">
        <div><p className="eyebrow">大哉問題組</p><h2 id="question-picker-dialog-title">{questionSet.label}</h2></div>
        <button ref={closeButtonRef} className="icon-button" type="button" aria-label="關閉題目選擇" onClick={onClose}>×</button>
      </header>
      <ol className="question-picker-list">
        {questionSet.questions.map((question, index) => <li key={question}><button type="button" onClick={() => onSelect(question)}><span aria-hidden="true">{index + 1}</span><span>{question}</span></button></li>)}
      </ol>
    </section>
  </div>
}

function CurrentQuestion({ question, label = '本次大哉問' }) {
  if (!clean(question)) return null
  return <aside className="current-question"><span>{label}</span><p>{question}</p></aside>
}

function OfficialAccountLinks() {
  const accounts = [
    { name: '「SEL易想天開」Line官方帳號', url: 'https://lin.ee/Py3z2Uf', image: lineQrCode, alt: '「SEL易想天開」Line官方帳號 QR code' },
    { name: '臉書粉專', url: 'https://www.facebook.com/SEL.yijingboardgames/', image: facebookQrCode, alt: 'SEL易想天開臉書粉專 QR code' },
  ]
  return <div className="official-account-links"><p className="official-account-intro">立即加入「SEL易想天開」官方社群，掃描 QR code 或點選網址，接收最新活動與學習資源。</p>{accounts.map((account) => <article className="official-account" key={account.url}><a className="official-account-qr" href={account.url} target="_blank" rel="noreferrer" aria-label={`開啟${account.name}`}><img src={account.image} alt={account.alt} /></a><div className="official-account-details"><h4>{account.name}</h4><a className="official-account-url" href={account.url} target="_blank" rel="noreferrer">網址：{account.url}</a></div></article>)}</div>
}

function HexagramCarryover({ calculation, audience }) {
  if (!calculation?.original || !calculation?.comprehensive) return null
  const items = [
    ['自我管理', '本卦', calculation.original, calculation.originalId],
    ['社會覺察、換位思考', calculation.pairTitle, calculation.comprehensive, calculation.comprehensiveId],
  ]
  return <div className="hexagram-carryover" aria-label="本卦與配對卦摘要">
    {items.map(([label, title, data, id]) => {
      const { judgement1, judgement2 } = getAudienceFields(data, audience)
      return <article key={title}>
        <h3 className="hexagram-carryover-label">{label}</h3>
        <span>{title}</span>
        <strong>第 {data.seq} 卦 · {data.hexagram}</strong>
        <TrigramImages id={id} hexagram={data.hexagram} />
        <p>「{judgement1}」 &nbsp;&nbsp;&nbsp;「{judgement2}」</p>
        <p>大象辭：{data.commentary}</p>
      </article>
    })}
  </div>
}

function SolutionsStep({ journal, update }) {
  const [draftSolution, setDraftSolution] = useState('')
  const [summaryText, setSummaryText] = useState(() => journal.preSolutions.map(clean).filter(Boolean).map((solution, index) => `${index + 1}. ${solution}`).join('\n'))
  const summaryRef = useRef(null)
  const draftRef = useRef(null)
  const scrollSummaryAfterAddRef = useRef(false)
  const formatSolutions = (items) => items.map((solution, index) => `${index + 1}. ${solution}`).join('\n')
  const parseSolutions = (value) => value
    .split('\n')
    .map((line) => line.replace(/^\s*\d+[.)、．]\s*/, '').trim())
    .filter(Boolean)
  const updateFromSummary = (value) => {
    setSummaryText(value)
    update({ preSolutions: parseSolutions(value) })
  }
  const addSolution = () => {
    const nextSolution = clean(draftSolution)
    if (!nextSolution) return
    const nextSolutions = [...parseSolutions(summaryText), nextSolution]
    scrollSummaryAfterAddRef.current = true
    setSummaryText(formatSolutions(nextSolutions))
    update({ preSolutions: nextSolutions })
    setDraftSolution('')
  }
  useLayoutEffect(() => {
    draftRef.current?.focus()
  }, [])
  useLayoutEffect(() => {
    if (!scrollSummaryAfterAddRef.current) return
    scrollSummaryAfterAddRef.current = false
    if (summaryRef.current) summaryRef.current.scrollTop = summaryRef.current.scrollHeight
    draftRef.current?.focus()
  }, [summaryText])
  return <section className="step-section"><div className="eyebrow">第 3 步，共 8 步：卜卦前解方 </div><h2>卜卦前先想想看有哪些解決方案？</h2><p className="helper">請先記下此刻想到的可行解決方案，稍後再與卦象帶來的啟發進行比較。</p>
    <CurrentQuestion question={journal.questionText} />
    <div className="solution-builder">
      <label className="solution-draft-label">請輸入一個可行的解方
        <textarea ref={draftRef} className="solution-draft" value={draftSolution} rows="2" aria-label="請輸入一個可行的解方" onChange={(event) => setDraftSolution(event.target.value)} />
      </label>
      <button className="secondary add-solution-button" onClick={addSolution} disabled={!clean(draftSolution)}>＋ 新增解方</button>
      <h3>已記錄的解方如下(可直接編輯): </h3>
      <textarea ref={summaryRef} className="solution-summary" value={summaryText} rows="9" aria-label="已經想到的解方列表(可以直接編輯)" onChange={(event) => updateFromSummary(event.target.value)} />
      
    </div>
  </section>
}

function DiceStep({ journal, update }) {
  const dice = journal.dice
  const calculation = getCalculation(dice)
  const [isRolling, setIsRolling] = useState(false)
  const [rollingValue, setRollingValue] = useState(null)
  const [manualValue, setManualValue] = useState('')
  const [manualError, setManualError] = useState('')
  const rollInterval = useRef(null)
  const rollTimeout = useRef(null)
  useEffect(() => () => {
    window.clearInterval(rollInterval.current)
    window.clearTimeout(rollTimeout.current)
  }, [])
  const rollDie = () => {
    if (isRolling || dice.length >= 6) return
    setManualError('')
    setIsRolling(true)
    setRollingValue(Math.floor(Math.random() * 6) + 1)
    rollInterval.current = window.setInterval(() => setRollingValue(Math.floor(Math.random() * 6) + 1), 80)
    rollTimeout.current = window.setTimeout(() => {
      window.clearInterval(rollInterval.current)
      const value = Math.floor(Math.random() * 6) + 1
      setRollingValue(value)
      update({ dice: [...dice, value] })
      setIsRolling(false)
    }, 700)
  }
  const submitManualDie = () => {
    if (isRolling || dice.length >= 6) return
    const value = Number(manualValue)
    if (!Number.isInteger(value) || value < 1 || value > 6) {
      setManualError('請輸入 1 到 6 之間的整數點數。')
      return
    }
    setManualError('')
    setRollingValue(value)
    setManualValue('')
    update({ dice: [...dice, value] })
  }
  const nextLine = LINE_NAMES[dice.length]
  return <section className="step-section dice-step"><div><div className="eyebrow">第 4 步，共 8 步：擲骰起卦 </div><h2>請由下而上擲骰依序建立六爻</h2><p className="helper">依初爻、二爻、三爻、四爻、五爻、上爻的順序，每次按下按鈕擲出一顆骰子。奇數為陽爻，偶數為陰爻。</p>
    <div className="dice-roller"><div className={`die ${isRolling ? 'is-rolling' : ''}`} aria-live="polite" aria-label={isRolling ? '骰子正在滾動' : rollingValue ? `最近擲出 ${rollingValue} 點` : '尚未擲骰'}><DiceFace value={rollingValue || 1} /></div><div><p className="roll-count">第 {Math.min(dice.length + 1, 6)}／6 次 · {nextLine || '六爻已完成'}</p><button className="primary roll-button" onClick={rollDie} disabled={isRolling || dice.length >= 6}>{isRolling ? '骰子滾動中…' : dice.length >= 6 ? '已完成六次擲骰' : `由電腦擲出${nextLine}`}</button><div className="manual-dice-entry"><span id="manual-dice-label">在手動擲骰子🎲後，在此記錄骰子點數：</span><select value={manualValue} aria-label="手動擲骰點數" aria-describedby="manual-dice-label" onChange={(event) => { setManualValue(event.target.value); setManualError('') }} disabled={isRolling || dice.length >= 6}><option value="">1-6</option>{[1, 2, 3, 4, 5, 6].map((value) => <option key={value} value={value}>{value}</option>)}</select><button className="secondary" onClick={submitManualDie} disabled={isRolling || dice.length >= 6}>手動擲骰點數</button></div>{manualError && <p className="manual-dice-error">{manualError}</p>}</div></div>
    <div className="dice-list">{LINE_NAMES.map((name, index) => { const value = dice[index]; return <div className={`dice-entry ${value ? 'recorded' : ''}`} key={name}><span>第 {index + 1} 次：{name}</span><strong>{value ? <DiceFace value={value} compact /> : '等待擲骰'}</strong>{value && <small>{value % 2 ? '奇數 · 陽爻' : '偶數 · 陰爻'}</small>}</div> })}</div>
    {!calculation ? <p className="notice">尚餘 {6 - dice.length} 爻。完成第六爻後才會查詢完整本卦。</p> : <div className="result-chip">六爻已完成，可前往查看本卦與綜卦。</div>}
    {dice.length > 0 && <button className="danger-link" onClick={() => { if (window.confirm('確定清除全部六爻嗎？此操作無法復原。')) update({ dice: [] }) }}>清除全部六爻</button>}</div>
    <aside className="hex-preview"><h3>累積卦象</h3><HexagramLines partialDice={dice} labelled /><p>{dice.length === 6 ? '已完成六爻' : `已記錄 ${dice.length} 爻`}</p></aside>
  </section>
}

function ResultsStep({ journal }) {
  const calculation = getCalculation(journal.dice)
  const audience = getAudience(journal)
  const [isGuideOpen, setIsGuideOpen] = useState(false)
  const guideButtonRef = useRef(null)
  const closeGuide = () => {
    setIsGuideOpen(false)
    window.setTimeout(() => guideButtonRef.current?.focus(), 0)
  }
  const guideButton = <><button ref={guideButtonRef} className="secondary guide-button" onClick={() => setIsGuideOpen(true)}>卜卦解卦指南</button>{isGuideOpen && <GuideDialog onClose={closeGuide} />}</>
  if (!calculation) return <section className="step-section"><div className="eyebrow">第 5 步，共 8 步：卦象結果</div><h2>起卦得到的本卦與綜卦／錯卦</h2><CurrentQuestion question={journal.questionText} /><div className="step-guide-action">{guideButton}</div><div className="notice error">請先完成六次擲骰，才能檢視卦象結果。</div></section>
  return <section className="step-section"><div className="eyebrow">第 5 步，共 8 步：卦象結果</div><h2>起卦得到的本卦與綜卦／錯卦</h2><p className="helper">翻閱兩張牌卡，讓金句、SEL 連結與大象辭帶來新的觀看角度。</p><CurrentQuestion question={journal.questionText} /><div className="step-guide-action">{guideButton}</div><div className="card-grid"><Card title="本卦" data={calculation.original} id={calculation.originalId} audience={audience} /><Card title={calculation.pairTitle} data={calculation.comprehensive} id={calculation.comprehensiveId} audience={audience} /></div></section>
}

function GuideDialog({ onClose }) {
  const closeButtonRef = useRef(null)
  useEffect(() => {
    closeButtonRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  const sections = [
    {
      title: '一、《易經》不是算命，而是觀念指南針，盲點偵測器',
      points: ['「我原本覺得算命是迷信，但發現易經更像是給建議與方向！」', '「好的卦不一定代表好結果，還是要努力去做。」'],
    },
    {
      title: '二、沒有絕對的命運，只有你怎麼看待與選擇',
      points: ['「卦象的意義不是定論，而是給我參考與提醒。」', '「命運不能決定我，心態與行動才是關鍵。」'],
    },
    {
      title: '三、轉念思維，從「凶卦」中找到正向力量',
      points: ['「壞卦不等於壞事，有可能是提醒我該努力。」', '「塞翁失馬，焉知非福」與「陰陽共生」，理解不確定性的工具。'],
    },
    {
      title: '四、學會發問，也學會觀察自己',
      points: ['「我學到怎麼問問題，也學到怎麼解釋問題。」', '「透過卦象理解我自己的處境，滿有趣的！」', '「將占卜作為反思和對話的工具，不只是單向的尋求解答」。'],
    },
  ]
  return <div className="guide-dialog-backdrop no-print" role="presentation" onMouseDown={onClose}>
    <section className="guide-dialog" role="dialog" aria-modal="true" aria-labelledby="guide-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
      <header className="guide-dialog-header"><h2 id="guide-dialog-title">卜卦解卦指南</h2><button ref={closeButtonRef} className="icon-button" aria-label="關閉卜卦解卦指南" onClick={onClose}>×</button></header>
      <div className="guide-dialog-content">
        {sections.map((section) => <section className="guide-section" key={section.title}><h3>{section.title}</h3><ul>{section.points.map((point) => <li key={point}><blockquote>{point}</blockquote></li>)}</ul></section>)}
      </div>
    </section>
  </div>
}

function ReflectionsStep({ journal, update }) {
  const calculation = getCalculation(journal.dice)
  const audience = getAudience(journal)
  const observationReflection = getObservationReflection(journal)
  return <section className="step-section"><div className="eyebrow">第 6 步，共 8 步：觀象反思</div><h2>受卦象啟發，提出新的解決方案</h2><p className="helper">個人／小組共同根據本卦和綜/錯卦的卦象和金句，對設定問題進行反思。</p><CurrentQuestion question={journal.questionText} />
    <HexagramCarryover calculation={calculation} audience={audience} />
    <ChangingHexagram calculation={calculation} selection={journal.changingHexagram} audience={audience} update={update} />
    <article className="reflection-card"><h3>個人／小組根據本卦和綜/錯卦的卦象和金句的啟發，對設定問題提出新的解決方案</h3><textarea rows="10" value={observationReflection} placeholder="請記錄個人／小組根據本卦和綜/錯卦的卦象和金句的觀察與思考後，對設定問題所產生新的解決方案。" aria-label="觀象反思" onChange={(event) => update({ observationReflection: event.target.value })} /></article>
  </section>
}

function ChangingHexagram({ calculation, selection, audience, update }) {
  const [error, setError] = useState('')
  const [isGuideOpen, setIsGuideOpen] = useState(false)
  const guideButtonRef = useRef(null)
  const result = getChangingResult(calculation, selection)

  const closeGuide = () => {
    setIsGuideOpen(false)
    window.setTimeout(() => guideButtonRef.current?.focus(), 0)
  }

  const generate = () => {
    if (!calculation?.original) {
      setError('請先完成六次擲骰並確認本卦資料。')
      return
    }
    if (!globalThis.crypto?.getRandomValues) {
      setError('此瀏覽器無法產生隨機變爻，請使用支援安全隨機數的瀏覽器。')
      return
    }
    const line = drawChangingLine((sample) => globalThis.crypto.getRandomValues(sample))
    const nextSelection = { originalId: calculation.originalId, line }
    const nextResult = getChangingResult(calculation, nextSelection)
    if (nextResult.error) {
      setError(nextResult.error)
      return
    }
    setError('')
    update({ changingHexagram: nextSelection })
  }

  const fields = result?.data ? getAudienceFields(result.data, audience) : null
  return <section className="changing-hexagram" aria-labelledby="changing-hexagram-title">
    <h3 id="changing-hexagram-title">變卦</h3>
    <p>從本卦的六爻中隨機選出一爻，將陰陽互換，形成變卦。透過不同卦象，思考情境可能如何改變，以及自己可以如何調整與回應。</p>
    <p className="changing-hexagram-reminder">變卦提供反思與探索的方向，不代表未來一定會發生。「如果情況改變，我能調整什麼？」「有哪些人可以協助我？」</p>
    <div className="changing-hexagram-actions">
      <button className="primary" type="button" onClick={generate} disabled={!calculation?.original}>產生變卦</button>
      <button ref={guideButtonRef} className="sel-link" type="button" aria-haspopup="dialog" onClick={() => setIsGuideOpen(true)}>什麼是變卦和爻變</button>
    </div>
    {!calculation?.original && <p className="field-hint">請先完成六次擲骰，才能產生變卦。</p>}
    {(error || result?.error) && <p className="notice error" role="alert">{error || result.error}</p>}
    {result?.data && <div className="changing-hexagram-result" aria-live="polite">
      <p className="changing-line-description">變爻：第 {result.line} 爻（{LINE_NAMES[result.line - 1]}），{result.originalBit === '1' ? '陽爻 → 陰爻' : '陰爻 → 陽爻'}</p>
      <article className="changing-hexagram-card"><h4>變卦：第 {result.data.seq} 卦・{result.data.hexagram}</h4><HexagramLines id={result.id} labelled changingLine={result.line} /><TrigramImages id={result.id} hexagram={result.data.hexagram} /><p>「{fields.judgement1}」　「{fields.judgement2}」</p><p>大象辭：{result.data.commentary}</p></article>
    </div>}
    {isGuideOpen && <ChangingHexagramGuideDialog onClose={closeGuide} />}
  </section>
}

function ChangingHexagramGuideDialog({ onClose }) {
  const closeButtonRef = useRef(null)
  useEffect(() => {
    closeButtonRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'Tab') {
        event.preventDefault()
        closeButtonRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return <div className="sel-dialog-backdrop no-print" role="presentation" onMouseDown={onClose}>
    <section className="sel-dialog changing-hexagram-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="changing-hexagram-guide-title" onMouseDown={(event) => event.stopPropagation()}>
      <header className="sel-dialog-header"><h2 id="changing-hexagram-guide-title">什麼是變卦和爻變</h2><button ref={closeButtonRef} className="icon-button" type="button" aria-label="關閉變卦和爻變說明" onClick={onClose}>×</button></header>
      <img src={changingHexagramGuideImage} alt="爻變說明：隨機改變本卦的一爻形成變卦，探索未來可能的情境，並思考如何調整自己與採取行動。" />
    </section>
  </div>
}

function IntegrationStep({ journal, update }) {
  const calculation = getCalculation(journal.dice)
  return (
    <section className="step-section">
      <div className="eyebrow">第 7 步，共 8 步：AI 解卦、SEL 反思與行動心得總結</div>
          {/* <CurrentQuestion question={journal.questionText} /> */}
      <AiReflectionPanel journal={journal} calculation={calculation} />
      <div className="stack-fields">
        <label>請把 AI 的回覆貼在下面，需要的話可以修改。<textarea rows="4" value={journal.sharedInterpretation} placeholder="AI 的回覆" onChange={(event) => update({ sharedInterpretation: event.target.value })} /></label>
        <label>下一步行動和心得總結<textarea rows="5" value={journal.nextActionSummary || ''} placeholder={'我要做什麼？何時開始？如何知道自己做到了？\n\n心得總結：'} onChange={(event) => update({ nextActionSummary: event.target.value })} /></label>
      </div>
    </section>
  )
}

export function AiReflectionPanel({ journal, calculation }) {
  const [copyStatus, setCopyStatus] = useState('')
  const question = clean(journal.questionText) || '尚未填寫本次大哉問'
  const originalName = calculation?.original ? `第 ${calculation.original.seq} 卦 · ${calculation.original.hexagram}` : '尚未完成六次擲骰'
  const pairName = calculation?.comprehensive ? `${calculation.pairTitle} · 第 ${calculation.comprehensive.seq} 卦 · ${calculation.comprehensive.hexagram}` : '尚未完成六次擲骰'
  const changing = getChangingResult(calculation, journal.changingHexagram)
  const changingName = changing?.data ? `第 ${changing.data.seq} 卦 · ${changing.data.hexagram}\n變爻：第 ${changing.line} 爻（${LINE_NAMES[changing.line - 1]}），${changing.originalBit === '1' ? '陽爻 → 陰爻' : '陰爻 → 陽爻'}` : null
  const prompt = buildAiReflectionPrompt({ question, originalName, pairName, changingName })

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      setCopyStatus('AI 解讀提示詞已複製到剪貼簿。')
    } catch {
      setCopyStatus('無法自動複製，請選取下方文字後手動複製。')
    }
  }

  return <div className="ai-reflection-panel">
    {/* <section className="ai-context" aria-labelledby="ai-context-title"><h3 id="ai-context-title">本次解讀資訊</h3><dl><div><dt>本次大哉問</dt><dd>{question}</dd></div><div><dt>本卦</dt><dd>{originalName}</dd></div><div><dt>綜卦／錯卦</dt><dd>{pairName}</dd></div></dl></section> */}
    {/*<section className="ai-context" aria-labelledby="ai-context-title"><div><dt>本次大哉問</dt><dd>{question}</dd></div></section> */}
    {(!clean(journal.questionText) || !calculation) && <p className="notice error">請完成本次大哉問與六次擲骰後，再取得包含完整卦象資訊的 AI 解讀提示詞。</p>}
    {changing?.error && <p className="notice error" role="alert">{changing.error}</p>}
    <section className="ai-prompt-panel" aria-labelledby="ai-prompt-title"><h3 id="ai-prompt-title">AI 解讀提示詞</h3><p>已將本次問題與卦象資料帶入。複製後可貼到您使用的 AI 工具，取得以本卦為主、連結 SEL 五大核心能力的反思與行動建議。</p><div className="ai-prompt-actions ai-prompt-actions-top"><button className="primary" type="button" onClick={copyPrompt}>複製 AI 提示詞</button></div><textarea className="ai-prompt-text" value={prompt} readOnly rows="10" aria-label="AI 解讀提示詞內容" /><div className="ai-prompt-actions"><p className="copy-status" role="status" aria-live="polite">{copyStatus}</p></div></section>
  </div>
}

const valueOrBlank = (value) => clean(value || '') || '尚未填寫'
function JournalPreview({ journal, previewRef }) {
  const result = getCalculation(journal.dice)
  const changing = getChangingResult(result, journal.changingHexagram)
  const audience = getAudience(journal)
  const observationReflection = getObservationReflection(journal)
  const isGroupLearning = journal.mode === 'group'
  const memberNames = journal.members.filter(clean).join('、')
  const hexSection = (title, data, id, changingLine = null) => {
    const { judgement1, judgement2, sel1, sel2 } = getAudienceFields(data, audience)
    return <section className="print-block"><h3>{title}</h3>{data ? <><div className="preview-hex"><HexagramLines id={id} changingLine={changingLine} /><div><strong>第 {data.seq} 卦 · {data.hexagram}</strong>{changingLine && title !== '變卦' && <p>ID：{id}</p>}<TrigramImages id={id} hexagram={data.hexagram} /><p>{data.imagetext}</p></div></div><p>金句：{judgement1}；{judgement2}</p><p>SEL：{sel1}、{sel2}</p><p>大象辭：{data.commentary}</p></> : <p>尚未完成六爻</p>}</section>
  }
  return <div className="journal-preview" ref={previewRef}><header><p className="eyebrow">SEL 易想天開</p><h1>學習日誌</h1><p>{formatDate(journal.activityAt)} · {isGroupLearning ? '小組學習' : '個人學習'}</p>{isGroupLearning && <><p>組別名稱：{valueOrBlank(journal.groupName)}</p><p>成員：{memberNames || '尚未填寫'}</p></>}</header>
    <section className="print-block"><h3>問題</h3><p>{valueOrBlank(journal.questionText)}</p>{journal.emotions?.length > 0 && <><h3>選擇的情緒</h3><p>{journal.emotions.join('、')}</p></>}<h3>卜卦前的解方</h3><ol>{journal.preSolutions.filter(clean).length ? journal.preSolutions.filter(clean).map((item, index) => <li key={index}>{item}</li>) : <li>尚未填寫</li>}</ol></section>
    {hexSection('本卦', result?.original, result?.originalId, changing?.data ? changing.line : null)}{hexSection('綜卦', result?.comprehensive, result?.comprehensiveId)}
    {changing?.data && <><section className="print-block"><h3>變爻</h3><p>第 {changing.line} 爻（{LINE_NAMES[changing.line - 1]}），{changing.originalBit === '1' ? '陽爻 → 陰爻' : '陰爻 → 陽爻'}</p><p>變卦提供反思與探索的方向，不代表未來一定會發生。</p></section>{hexSection('變卦', changing.data, changing.id, changing.line)}</>}
    {changing?.error && <section className="print-block"><p className="notice error">{changing.error}</p></section>}
    <section className="print-block"><h3>觀象反思</h3><p>{valueOrBlank(observationReflection)}</p></section>
    <section className="print-block"><h3>AI解卦</h3><p>AI解卦：{valueOrBlank(journal.sharedInterpretation)}</p></section>
    <section className="print-block"><h3>下一步行動和心得總結</h3><p>{valueOrBlank(journal.nextActionSummary)}</p></section>
    <section className="print-block journal-media-block pdf-page-break-before"><h3>SEL 易想天開與 SEL 五項能力</h3><img src={selSlideImage} alt="易經卦象與 SEL 五項能力的關聯圖" /></section>
    <section className="print-block journal-media-block pdf-page-break-before"><h3>加入 SEL 易想天開官方社群</h3><OfficialAccountLinks /></section>
    <section className="print-block journal-media-block pdf-page-break-before"><h3>SEL 易想天開卡牌</h3><img src={cardSetImage} alt="SEL 易想天開卡牌組，包含卡盒、卡牌與卦象說明卡" /></section>
    <footer>建立時間：{formatDate(journal.createdAt)}　最後更新：{formatDate(journal.updatedAt)}　資料版本：{journal.hexagramDataVersion}</footer>
  </div>
}

function ExportStep({ journal, complete }) {
  const [isFanClubOpen, setIsFanClubOpen] = useState(false)
  const [isPurchaseOpen, setIsPurchaseOpen] = useState(false)
  const [isPdfGenerating, setIsPdfGenerating] = useState(false)
  const [pdfError, setPdfError] = useState('')
  const purchaseButtonRef = useRef(null)
  const previewRef = useRef(null)
  const closePurchase = () => {
    setIsPurchaseOpen(false)
    window.setTimeout(() => purchaseButtonRef.current?.focus(), 0)
  }
  const downloadPdf = async () => {
    const preview = previewRef.current
    if (!preview || isPdfGenerating) return
    setIsPdfGenerating(true)
    setPdfError('')
    try {
      await document.fonts?.ready
      await Promise.all(Array.from(preview.querySelectorAll('img')).map(async (image) => {
        if (!image.complete) await new Promise((resolve) => {
          image.addEventListener('load', resolve, { once: true })
          image.addEventListener('error', resolve, { once: true })
        })
        await image.decode?.().catch(() => {})
      }))
      const capturePreview = window.html2canvas
      const PdfDocument = window.jspdf?.jsPDF
      if (!capturePreview || !PdfDocument) throw new Error('PDF libraries are unavailable')
      preview.classList.add('pdf-capture')
      let canvas
      let protectedMediaRanges
      let forcedPageBreaks
      try {
        canvas = await capturePreview(preview, {
          backgroundColor: '#ffffff',
          logging: false,
          scale: Math.min(window.devicePixelRatio || 1, 2),
          useCORS: true,
          windowWidth: preview.scrollWidth,
          onclone: (clonedDocument) => {
            clonedDocument.documentElement.style.background = '#ffffff'
            clonedDocument.body.style.background = '#ffffff'
            const clonedPreview = clonedDocument.querySelector('.journal-preview.pdf-capture')
            if (clonedPreview) {
              clonedPreview.style.position = 'fixed'
              clonedPreview.style.top = '0'
              clonedPreview.style.left = '0'
              clonedPreview.style.background = '#ffffff'
              clonedPreview.style.border = '0'
              clonedPreview.style.boxShadow = 'none'
            }
          },
        })
        const previewTop = preview.getBoundingClientRect().top
        const canvasPixelsPerCssPixel = canvas.height / preview.scrollHeight
        const protectedMedia = [...new Set(Array.from(preview.querySelectorAll('img'), (image) => image.closest('.journal-media-block, .trigram-images') || image))]
        protectedMediaRanges = protectedMedia.map((element) => {
          const bounds = element.getBoundingClientRect()
          return {
            top: Math.max(0, Math.floor((bounds.top - previewTop) * canvasPixelsPerCssPixel)),
            bottom: Math.min(canvas.height, Math.ceil((bounds.bottom - previewTop) * canvasPixelsPerCssPixel)),
          }
        }).filter(({ bottom, top }) => bottom > top).sort((first, second) => first.top - second.top)
        forcedPageBreaks = Array.from(preview.querySelectorAll('.pdf-page-break-before'), (element) => {
          const bounds = element.getBoundingClientRect()
          return Math.max(0, Math.floor((bounds.top - previewTop) * canvasPixelsPerCssPixel))
        }).filter((offset, index, offsets) => offset > 0 && offsets.indexOf(offset) === index).sort((first, second) => first - second)
      } finally {
        preview.classList.remove('pdf-capture')
      }
      const pdf = new PdfDocument({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      const margin = 10
      const pageWidth = pdf.internal.pageSize.getWidth() - margin * 2
      const pageHeight = pdf.internal.pageSize.getHeight() - margin * 2
      const pageHeightPx = Math.floor((pageHeight * canvas.width) / pageWidth)
      for (let offset = 0; offset < canvas.height;) {
        const forcedBreak = forcedPageBreaks.find((breakOffset) => breakOffset > offset)
        const preferredEnd = Math.min(offset + pageHeightPx, forcedBreak ?? canvas.height, canvas.height)
        const crossingMedia = protectedMediaRanges.find(({ top, bottom }) => top < preferredEnd && bottom > preferredEnd)
        const sliceEnd = crossingMedia && crossingMedia.top > offset ? crossingMedia.top : preferredEnd
        const sliceHeight = sliceEnd - offset
        const pageCanvas = document.createElement('canvas')
        pageCanvas.width = canvas.width
        pageCanvas.height = sliceHeight
        const context = pageCanvas.getContext('2d')
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, pageCanvas.width, pageCanvas.height)
        context.drawImage(canvas, 0, offset, canvas.width, sliceHeight, 0, 0, pageCanvas.width, sliceHeight)
        if (offset > 0) pdf.addPage()
        pdf.addImage(pageCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, pageWidth, (sliceHeight * pageWidth) / canvas.width, undefined, 'FAST')
        offset = sliceEnd
      }
      pdf.save(`SEL易想天開學習日誌-${new Date().toISOString().slice(0, 10)}.pdf`)
    } catch {
      setPdfError('PDF 產生失敗，請確認裝置有足夠可用記憶體後再試一次。')
    } finally {
      setIsPdfGenerating(false)
    }
  }
  return <section className="step-section export-step"><div className="eyebrow">第 8 步，共 8 步：收藏與分享</div><h2>預覽完整學習日誌</h2><p className="helper">選擇「列印／另存 PDF」後，可在瀏覽器列印視窗選擇另存為 PDF。未填欄位會標示為「尚未填寫」。</p>
    <div className="export-actions no-print"><button className="primary" onClick={downloadPdf} disabled={isPdfGenerating}>{isPdfGenerating ? '正在產生 PDF…' : '下載 PDF'}</button><button className="secondary" onClick={() => { complete(); window.print() }}>列印／另存 PDF</button><button className="secondary fan-club-button" onClick={() => setIsFanClubOpen(true)}>SEL易想天開官方帳號</button><button ref={purchaseButtonRef} className="secondary purchase-button" onClick={() => setIsPurchaseOpen(true)}>購買SEL易想天開卡牌</button></div>{pdfError && <p className="notice error no-print">{pdfError}</p>}{isFanClubOpen && <FanClubDialog onClose={() => setIsFanClubOpen(false)} />}{isPurchaseOpen && <CardPurchaseDialog onClose={closePurchase} />}<JournalPreview journal={journal} previewRef={previewRef} />
  </section>
}

function CardPurchaseDialog({ onClose }) {
  const closeButtonRef = useRef(null)
  useEffect(() => {
    closeButtonRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  return <div className="purchase-dialog-backdrop no-print" role="presentation" onMouseDown={onClose}>
    <section className="purchase-dialog" role="dialog" aria-modal="true" aria-labelledby="purchase-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
      <header className="purchase-dialog-header"><h2 id="purchase-dialog-title">「SEL易想天開」卡牌</h2><button ref={closeButtonRef} className="icon-button" aria-label="關閉購買卡牌資訊" onClick={onClose}>×</button></header>
      <div className="purchase-dialog-content">
        <img src={cardSetImage} alt="SEL易想天開卡牌組，包含卡盒、卡牌與卦象說明卡" />
        <div className="purchase-details"><p className="purchase-price">每套500元，麻煩匯款</p>
        <p>匯款資訊：</p>
        <dl><div><dt>台新銀行西門分行</dt><dd>061 10 0182304 00</dd><dd>蘇秋錦</dd></div></dl>
        <p>若是需要統編，我們會開含統一編號的電子發票，請加5%營業稅後，請滙款525元到以下帳號：</p>
         <dl><div><dt>第一銀行007 林口工二分行</dt><dd>銀行帳戶: 20810022021</dd><dd>戶名:「愛的影響力文教有限公司」</dd></div></dl>
        <p>匯款之後提供匯款帳號後四碼<br />同時提供手機號碼，地址<br /><a href="mailto:ellischang95@gmail.com">Email 給 ellischang95@gmail.com</a><br />我們會儘快安排出貨</p></div>
      </div>
    </section>
  </div>
}

function FanClubDialog({ onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  return <div className="fan-club-dialog-backdrop no-print" role="presentation" onMouseDown={onClose}>
    <section className="fan-club-dialog" role="dialog" aria-modal="true" aria-labelledby="fan-club-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
      <div className="fan-club-dialog-header"><h2 id="fan-club-dialog-title">加入 SEL 易想天開官方社群</h2><button className="icon-button" aria-label="關閉官方社群資訊" onClick={onClose}>×</button></div>
      <OfficialAccountLinks />
    </section>
  </div>
}

function SelDialog({ onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  return <div className="sel-dialog-backdrop no-print" role="presentation" onMouseDown={onClose}>
    <section className="sel-dialog" role="dialog" aria-modal="true" aria-labelledby="sel-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
      <div className="sel-dialog-header"><div><p className="eyebrow">SOCIAL-EMOTIONAL LEARNING</p><h2 id="sel-dialog-title">什麼是 SEL？</h2></div><button className="icon-button" aria-label="關閉 SEL 說明" onClick={onClose}>×</button></div>
      <p className="sel-definition">SEL 不只是情緒控制，更是成為能理解自己、理解他人，並作出適切選擇的人。</p>
      <img className="sel-slide-image" src={selSlideImage} alt="易經卦象與 SEL 五項能力的關聯圖" />
      <div className="sel-capabilities">{SEL_CAPABILITIES.map((capability, index) => <article key={capability.name} className={`sel-capability capability-${index + 1}`}><span>{index + 1}</span><h3>{capability.name}</h3><small>{capability.english}</small><p>{capability.description}</p></article>)}</div>
    </section>
  </div>
}

function UntieTheKnotDialog({ onClose }) {
  const closeButtonRef = useRef(null)
  useEffect(() => {
    closeButtonRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  return <div className="sel-dialog-backdrop no-print" role="presentation" onMouseDown={onClose}>
    <section className="sel-dialog untie-knot-dialog" role="dialog" aria-modal="true" aria-labelledby="untie-knot-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
      <header className="sel-dialog-header"><h2 id="untie-knot-dialog-title">什麼是易解心結</h2>  
      <button ref={closeButtonRef} className="icon-button" type="button" aria-label="關閉易解心結說明" onClick={onClose}>×</button></header>
      <img className="untie-knot-image" src={untieKnotImage} alt="易解心結說明圖" /><br></br>
      <img className="untie-knot-image" src={untieTheKnotImage} alt="易解心結說明圖" />
    </section>
  </div>
}

function UserGuideDialog({ onClose }) {
  const closeButtonRef = useRef(null)
  useEffect(() => {
    closeButtonRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  return <div className="sel-dialog-backdrop no-print" role="presentation" onMouseDown={onClose}>
    <section className="sel-dialog user-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="user-guide-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
      <header className="sel-dialog-header"><div><p className="eyebrow">使用指南</p><h2 id="user-guide-dialog-title">SEL 易想天開學習日誌使用指南</h2></div><button ref={closeButtonRef} className="icon-button" type="button" aria-label="關閉使用指南" onClick={onClose}>×</button></header>
      <div className="user-guide-content"><p className="user-guide-intro">{USER_GUIDE_INTRO}</p>{USER_GUIDE_SECTIONS.map((section) => <section className="user-guide-section" key={section.title}><h3>{section.title}</h3><ol>{section.items.map((item) => <li key={item}>{item}</li>)}</ol></section>)}</div>
    </section>
  </div>
}

function ClassCultureDialog({ onClose }) {
  const closeButtonRef = useRef(null)
  const capabilities = [
    ['① 自我覺察｜我現在怎麼了？', '知道自己的情緒、優勢、限制與真正想要的是什麼。'],
    ['② 情緒調節｜我能不能穩住自己？', '面對失敗、焦慮、比較與壓力，不被情緒完全牽著走。'],
    ['③ 認知彈性｜事情一定只能這樣嗎？', '能換角度、重新詮釋問題，甚至在困境中看見新的可能。'],
    ['④ 決策行動｜不知道答案，還能不能走？', 'AI可以給答案，但人生很多問題沒有標準答案。要學會在資訊不完整時做選擇。'],
    ['⑤ 復原成長｜跌倒之後，我能不能變得更強？', '把挫折從「我不行」轉化成「我從這裡學到了什麼」。'],
  ]
  useEffect(() => {
    closeButtonRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  return <div className="sel-dialog-backdrop no-print" role="presentation" onMouseDown={onClose}>
    <section className="sel-dialog class-culture-dialog" role="dialog" aria-modal="true" aria-labelledby="class-culture-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
      <header className="sel-dialog-header"><h2 id="class-culture-dialog-title">#1 AI軟實力</h2><button ref={closeButtonRef} className="icon-button" type="button" aria-label="關閉 AI 軟實力" onClick={onClose}>×</button></header>
      <section className="ai-softskill-content" aria-labelledby="ai-softskill-title">
        <h3 id="ai-softskill-title">AI時代最重要的素養：心理韌性</h3>
        <p>心理韌性包含五個核心能力：</p>
        <ol>{capabilities.map(([title, description]) => <li key={title}><strong>{title}</strong><span>{description}</span></li>)}</ol>
      </section>
      <div className="class-culture-images"><img src={aiSoftskillImage1} alt="AI 時代心理韌性軟實力說明（一）" /><br /><br /><img src={aiSoftskillImage2} alt="AI 時代心理韌性軟實力說明（二）" /></div>
    </section>
  </div>
}

function App() {
  const [journals, setJournals] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [] } catch { return [] } })
  const [activeId, setActiveId] = useState(null)
  const [step, setStep] = useState(0)
  const [homeAudience, setHomeAudience] = useState('adult')
  const [saveState, setSaveState] = useState('已儲存')
  const [isSelDialogOpen, setIsSelDialogOpen] = useState(false)
  const [isUserGuideOpen, setIsUserGuideOpen] = useState(false)
  const [isClassCultureOpen, setIsClassCultureOpen] = useState(false)
  const [isUntieKnotDialogOpen, setIsUntieKnotDialogOpen] = useState(false)
  const active = journals.find((item) => item.journalId === activeId)
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(journals)); setSaveState('已儲存') } catch { setSaveState('儲存失敗') } }, [journals])
  const update = (changes) => { setSaveState('儲存中'); setJournals((items) => items.map((item) => {
    if (item.journalId !== activeId) return item
    const originalChanged = changes.dice && getCalculation(item.dice)?.originalId !== getCalculation(changes.dice)?.originalId
    return { ...item, ...changes, ...(originalChanged ? { changingHexagram: null } : {}), updatedAt: new Date().toISOString() }
  })) }
  const start = (journal = createJournal(homeAudience), startingStep = 0) => { setJournals((items) => items.some((item) => item.journalId === journal.journalId) ? items : [journal, ...items]); setActiveId(journal.journalId); setStep(startingStep) }
  const remove = (id) => { if (window.confirm('確定刪除這份學習日誌嗎？')) setJournals((items) => items.filter((item) => item.journalId !== id)) }
  const duplicate = (journal) => { const copy = { ...journal, journalId: makeId(), status: 'draft', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }; start(copy) }
  const canProceed = () => !active || step !== 1 || Boolean(clean(active.questionText))
  const complete = () => update({ status: 'completed' })

  if (!active) return <><main className="home-shell"><header className="home-hero"><div><p className="eyebrow">SEL · 易想天開</p> 
  <img className="home-logo" src={logoImage} alt="SEL · 易想天開" />
  <p><b>建立新日誌</b>: 透過循序漸進的引導，協助設定問題、提出初步解方，到擲骰起卦、觀察卦象並提出新的解決方案；接著運用 AI 解讀卦象，連結 SEL 反思，形成行動方案，最後完成學習紀錄。</p>
  <p><b>易解心結</b>: 「易解心結」快速鍵，專門針對老師與學生一對一、處理學生間矛盾和家長問題所設計。
直接進入「擲骰起卦」得到兩個互補的卦與四個金句，促進換位思考、自我覺察，共同化解矛盾並找到新的行動方案。</p>
<section className="hero-resources">
  <p><b>經典創新工作坊 提供相關SEL教學資源</b></p>
  <ol>
    <li><a href="https://sites.google.com/view/innovative-classic" target="_blank" rel="noreferrer">高中古文－SEL教學資源</a></li>
    <li><a href="https://drive.google.com/drive/folders/1nANddg1a_21ggJMHdxx2dFi7c7o-OJ0D" target="_blank" rel="noreferrer">國中古文－SEL教學資源</a></li>
    <li><a href="https://www.youtube.com/@ChineseClassicsInnovation" target="_blank" rel="noreferrer">高中國中古文影片YouTube頻道</a></li>
  </ol>
</section>
  </div>
  <div className="home-hero-actions"><AudienceSelector audience={homeAudience} onChange={setHomeAudience} className="home-audience-selector" /><div className="home-info-links"><button className="sel-link" onClick={() => setIsUserGuideOpen(true)}>使用指南</button><button className="sel-link" onClick={() => setIsSelDialogOpen(true)}>什麼是 SEL？</button><a className="sel-link" href="https://www.youtube.com/shorts/3mkre5Q69LE" target="_blank" rel="noreferrer">什麼是易經八卦</a><button className="sel-link" onClick={() => setIsUntieKnotDialogOpen(true)}>什麼是易解心結</button><button className="sel-link" onClick={() => setIsClassCultureOpen(true)}>#1 AI軟實力</button></div><div className="home-primary-actions"><button className="primary hero-button" onClick={() => start()}>＋ 建立新日誌</button><button className="primary hero-button" onClick={() => start(createJournal(homeAudience), 3)}>易解心結</button></div></div></header>
    <section className="privacy-banner"><strong>本機保存</strong><span>你的反思內容只會保存在這台裝置的瀏覽器中。請在共用裝置上謹慎使用，並定期匯出備份。</span></section>
    <section className="journal-list"><div className="section-heading"><div><p className="eyebrow">YOUR JOURNALS</p><h2>學習報告</h2></div><span>{journals.length} 份紀錄</span></div>{journals.length ? <div className="journal-cards">{journals.map((journal) => <article key={journal.journalId} className="journal-item"><div><span className={`status ${journal.status}`}>{journal.status === 'completed' ? '已完成' : '草稿'}</span><h3>{valueOrBlank(journal.questionText)}</h3><p>{formatDate(journal.activityAt)} · {valueOrBlank(journal.groupName)}</p></div><div className="item-actions"><button className="secondary" onClick={() => { setActiveId(journal.journalId); setStep(0) }}>繼續編輯</button><button className="icon-button" title="另存副本" aria-label="另存副本" onClick={() => duplicate(journal)}>⧉</button><button className="icon-button danger" title="刪除" aria-label="刪除" onClick={() => remove(journal.journalId)}>×</button></div></article>)}</div> : <div className="empty-state"><span>☷</span><h3>還沒有學習日誌</h3><p>建立第一份日誌，跟著八個步驟展開一次新的觀看。</p></div>}</section></main>
    {isSelDialogOpen && <SelDialog onClose={() => setIsSelDialogOpen(false)} />}{isUserGuideOpen && <UserGuideDialog onClose={() => setIsUserGuideOpen(false)} />}{isUntieKnotDialogOpen && <UntieTheKnotDialog onClose={() => setIsUntieKnotDialogOpen(false)} />}{isClassCultureOpen && <ClassCultureDialog onClose={() => setIsClassCultureOpen(false)} />}</>

  const stepContent = [<BasicStep key="basic" journal={active} update={update} />, <QuestionStep key="question" journal={active} update={update} />, <SolutionsStep key="solutions" journal={active} update={update} />, <DiceStep key="dice" journal={active} update={update} />, <ResultsStep key="results" journal={active} />, <ReflectionsStep key="reflections" journal={active} update={update} />, <IntegrationStep key="integration" journal={active} update={update} />, <ExportStep key="export" journal={active} complete={complete} />][step]
  return <main className="app-shell"><header className="app-header no-print"><button className="brand" onClick={() => setActiveId(null)} aria-label="返回日誌列表"><span>易</span><b>易想天開</b></button><div className="header-actions"><AudienceSelector audience={getAudience(active)} onChange={(audience) => update({ audience })} className="header-audience-selector" />
    <button className="sel-link" onClick={() => setIsUserGuideOpen(true)}>使用指南</button><button className="sel-link" onClick={() => setIsSelDialogOpen(true)}>什麼是 SEL？</button><a className="sel-link" href="https://drive.google.com/drive/folders/1tjmzw8dopvKM_Gi_Q_piucDivz9bXHTb" target="_blank" rel="noreferrer">21世紀周易新解</a><div className="save-status"><i className={saveState === '已儲存' ? 'saved' : ''} />{saveState}</div><button className="exit-button" onClick={() => setActiveId(null)}>暫存離開</button></div></header>
    <div className="editor-layout"><aside className="step-nav no-print">{STEPS.map((name, index) => <button key={name} className={step === index ? 'active' : index < step ? 'done' : ''} onClick={() => setStep(index)}><span>{index < step ? '✓' : index + 1}</span>{name}</button>)}</aside>
      <div className="editor-main"><div className="mobile-progress no-print"><span>步驟 {step + 1}／8</span><strong>{STEPS[step]}</strong><div><i style={{ width: `${((step + 1) / 8) * 100}%` }} /></div></div>{stepContent}
        <nav className="step-actions no-print"><button className="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>← 上一步</button>{step < 7 ? <button className="primary" disabled={!canProceed()} onClick={() => setStep(step + 1)}>下一步 →</button> : <button className="primary" onClick={() => { complete(); window.alert('日誌已標記為完成。') }}>完成日誌</button>}</nav>
      </div></div>
    {isSelDialogOpen && <SelDialog onClose={() => setIsSelDialogOpen(false)} />}{isUserGuideOpen && <UserGuideDialog onClose={() => setIsUserGuideOpen(false)} />}
  </main>
}

export default App

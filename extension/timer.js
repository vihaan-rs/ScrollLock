const timer = document.querySelector('#timer')
const startBtn = document.querySelector('#startBtn')
const stopBtn = document.querySelector('#stopBtn')
const resetBtn = document.querySelector('#resetBtn')
const plusOneBtn = document.querySelector('#plusOneBtn')
const minusOneBtn = document.querySelector('#minusOneBtn')

let seconds = 25*60
let interval = null
let endTime = null
const FOCUS_TIMER_ALARM = 'focusTimerEnd'
const extensionStorage =
  typeof chrome !== 'undefined' && chrome.storage ? chrome.storage.local : null
const extensionAlarms =
  typeof chrome !== 'undefined' ? chrome.alarms : null

function saveTimerState(state) {
  if (extensionStorage) {
    extensionStorage.set(state)
  }
}

function clearTimerAlarm() {
  if (extensionAlarms) {
    extensionAlarms.clear(FOCUS_TIMER_ALARM)
  }
}

function scheduleTimerAlarm() {
  if (extensionAlarms && endTime !== null) {
    extensionAlarms.create(FOCUS_TIMER_ALARM, { when: endTime })
  }
}

function displayTime() {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  timer.textContent = `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

function finishTimer() {
  endTime = null
  clearInterval(interval)
  interval = null
  clearTimerAlarm()
  saveTimerState({
    isBlocking: false,
    timerEnd: null,
    remainingSeconds: 0
  })
  timer.style.color = 'red'
}

function updateRemainingTime() {
  if (endTime === null) return

  seconds = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
  displayTime()

  if (seconds === 0) {
    finishTimer()
  }
}

function startCountdown() {
  updateRemainingTime()
  if (endTime !== null && interval === null) {
    interval = setInterval(updateRemainingTime, 1000)
  }
}

displayTime()
timer.style.color = 'green'
timer.style.fontSize = '250px'
timer.style.fontFamily = 'lobster'
timer.style.textAlign = 'center'
timer.style.backgroundColor = 'black'

function restoreTimer(state) {
  const { isBlocking, timerEnd, remainingSeconds } = state
  seconds = remainingSeconds

  if (isBlocking && typeof timerEnd === 'number') {
    endTime = timerEnd
    startCountdown()
  } else {
    displayTime()
    if (seconds === 0) timer.style.color = 'red'
  }
}

if (extensionStorage) {
  extensionStorage.get(
    { isBlocking: false, timerEnd: null, remainingSeconds: 25 * 60 },
    restoreTimer
  )
} else {
  restoreTimer({ isBlocking: false, timerEnd: null, remainingSeconds: 25 * 60 })
}

startBtn.addEventListener('click', () => {
  if (interval !== null || seconds === 0) return

  endTime = Date.now() + seconds * 1000
  saveTimerState({
    isBlocking: true,
    timerEnd: endTime,
    remainingSeconds: seconds
  })
  scheduleTimerAlarm()
  startCountdown()
})

stopBtn.addEventListener('click', () => {
  if (endTime !== null) {
    seconds = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
  }
  endTime = null
  clearInterval(interval)
  interval = null
  clearTimerAlarm()
  saveTimerState({
    isBlocking: false,
    timerEnd: null,
    remainingSeconds: seconds
  })
  displayTime()
})

resetBtn.addEventListener('click', () => {
  endTime = null
  clearInterval(interval)
  interval = null
  seconds = 25 * 60
  clearTimerAlarm()
  saveTimerState({
    isBlocking: false,
    timerEnd: null,
    remainingSeconds: seconds
  })
  displayTime()
  timer.style.color = 'green'
})

plusOneBtn.addEventListener('click', () => {
  seconds += 60
  if (endTime !== null) {
    endTime = Date.now() + seconds * 1000
    scheduleTimerAlarm()
  }
  saveTimerState({ remainingSeconds: seconds, timerEnd: endTime })
  displayTime()
})

minusOneBtn.addEventListener('click', () => {
  seconds = Math.max(0, seconds - 60)
  if (endTime !== null) {
    endTime = Date.now() + seconds * 1000
    if (seconds === 0) {
      finishTimer()
      return
    }
    scheduleTimerAlarm()
  }
  saveTimerState({ remainingSeconds: seconds, timerEnd: endTime })
  displayTime()
})
       
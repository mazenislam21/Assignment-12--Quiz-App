/**
 * ============================================
 * QUESTION CLASS
 * ============================================
 * 
 * This class handles displaying and interacting with a single question.
 * 
 * PROPERTIES TO CREATE:
 * - quiz (Quiz) - Reference to the Quiz instance
 * - container (HTMLElement) - DOM element to render into
 * - onQuizEnd (Function) - Callback when quiz ends
 * - questionData (object) - Current question from quiz.getCurrentQuestion()
 * - index (number) - Current question index
 * - question (string) - The decoded question text
 * - correctAnswer (string) - The decoded correct answer
 * - category (string) - The decoded category name
 * - wrongAnswers (array) - Decoded incorrect answers
 * - allAnswers (array) - Shuffled array of all answers
 * - answered (boolean) - Has user answered? Starts false
 * - timerInterval (number) - The setInterval ID
 * - timeRemaining (number) - Seconds left, starts at 30 seconds
 * 
 * METHODS TO IMPLEMENT:
 * - constructor(quiz, container, onQuizEnd)
 * - decodeHtml(html) - Decode HTML entities like &amp;
 * - shuffleAnswers() - Shuffle answers randomly
 * - getProgress() - Calculate progress percentage
 * - displayQuestion() - Render the question HTML
 * - addEventListeners() - Add click handlers to answers
 * - removeEventListeners() - Cleanup handlers
 * - startTimer() - Start countdown
 * - stopTimer() - Stop countdown
 * - handleTimeUp() - When timer reaches 0
 * - checkAnswer(choiceElement) - Check if answer is correct
 * - highlightCorrectAnswer() - Show correct answer
 * - getNextQuestion() - Load next or show results
 * - animateQuestion(duration) - Transition to next
 * 
 * HTML ENTITIES:
 * The API returns text with HTML entities like:
 * - &amp; should become &
 * - &quot; should become "
 * - &#039; should become '
 * 
 * Use this trick to decode:
 * const doc = new DOMParser().parseFromString(html, 'text/html');
 * return doc.documentElement.textContent;
 * 
 * SHUFFLE ALGORITHM (Fisher-Yates):
 * for (let i = array.length - 1; i > 0; i--) {
 *   const j = Math.floor(Math.random() * (i + 1));
 *   [array[i], array[j]] = [array[j], array[i]];
 * }
 */



export default class Question {
  
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;
    
    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;
    
    // Decode HTML entities
    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    
    this.wrongAnswers = this.questionData.incorrect_answers.map(ans => this.decodeHtml(ans));
    
    // Shuffle all answers
    this.allAnswers = this.shuffleAnswers();
    
    // Game state for this question
    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15; // 15 seconds timer as required
  }
  
  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
  }
  
  shuffleAnswers() {
    const array = [this.correctAnswer, ...this.wrongAnswers];
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }
  
  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }
  
  displayQuestion() {
    const progressPercent = this.getProgress();
    const diffText = this.quiz.difficulty;
    const diffClass = diffText.toLowerCase();
    
    let diffIcon = 'fa-face-smile';
    if (diffClass === 'medium') diffIcon = 'fa-face-meh';
    else if (diffClass === 'hard') diffIcon = 'fa-skull';
    
    const answersHtml = this.allAnswers.map((ans, idx) => `
      <button class="answer-btn" data-answer="${ans}">
        <span class="answer-key">${idx + 1}</span>
        <span class="answer-text">${ans}</span>
      </button>
    `).join('');
    
    const htmlString = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${progressPercent}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.category}</span>
          </div>
          <div class="stat-badge difficulty ${diffClass}">
            <i class="fa-solid ${diffIcon}"></i>
            <span>${diffText}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
        </div>

        <h2 class="question-text">${this.question}</h2>

        <div class="answers-grid">
          ${answersHtml}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;
    
    this.container.innerHTML = htmlString;
    this.addEventListeners();
    this.startTimer();
  }
  
  addEventListeners() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.checkAnswer(btn);
      });
    });
    
    this.keyHandler = (e) => {
      if (this.answered) return;
      const key = e.key;
      const choiceIndex = parseInt(key) - 1;
      if (choiceIndex >= 0 && choiceIndex < this.allAnswers.length) {
        const targetBtn = buttons[choiceIndex];
        if (targetBtn) {
          this.checkAnswer(targetBtn);
        }
      }
    };
    
    document.addEventListener('keydown', this.keyHandler);
  }
  
  removeEventListeners() {
    if (this.keyHandler) {
      document.removeEventListener('keydown', this.keyHandler);
    }
  }
  
  startTimer() {
    const timerValueSpan = this.container.querySelector('.timer-value');
    const timerBadge = this.container.querySelector('.stat-badge.timer');
    
    this.timerInterval = setInterval(() => {
      this.timeRemaining--;
      if (timerValueSpan) {
        timerValueSpan.textContent = this.timeRemaining;
      }
      
      // Timer warning state when 5 seconds or less remain
      if (this.timeRemaining <= 5 && timerBadge) {
        timerBadge.classList.add('warning');
      }
      
      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }
  
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }
  
  handleTimeUp() {
    this.answered = true;
    this.removeEventListeners();
    
    // Play wrong sound
    const wrongSound = new Audio('https://raw.githubusercontent.com/techieshruti/Quiz-App-with-Timer/main/sounds/wrong.mp3');
    wrongSound.play().catch(err => console.log('Audio play failed:', err));
    
    // Show correct answer and disable options
    this.highlightCorrectAnswer();
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach(btn => {
      btn.classList.add('disabled');
    });
    
    // Display TIME'S UP message replacing keyboard hint
    const hintElement = this.container.querySelector('.keyboard-hint');
    if (hintElement) {
      hintElement.outerHTML = `
        <div class="time-up-message">
          <i class="fa-solid fa-clock"></i> TIME'S UP!
        </div>
      `;
    }
    
    this.animateQuestion();
  }
  
  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    
    this.stopTimer();
    this.removeEventListeners();
    
    const selectedAnswer = choiceElement.dataset.answer;
    const isCorrect = selectedAnswer.trim().toLowerCase() === this.correctAnswer.trim().toLowerCase();
    
    if (isCorrect) {
      choiceElement.classList.add('correct');
      this.quiz.incrementScore();
      
      // Play correct sound
      const correctSound = new Audio('https://raw.githubusercontent.com/techieshruti/Quiz-App-with-Timer/main/sounds/correct.mp3');
      correctSound.play().catch(err => console.log('Audio play failed:', err));
      
      // Update score display in UI
      const scoreValElement = this.container.querySelector('.score-item-value');
      if (scoreValElement) {
        scoreValElement.textContent = this.quiz.score;
      }
    } else {
      choiceElement.classList.add('wrong');
      
      // Play wrong sound
      const wrongSound = new Audio('https://raw.githubusercontent.com/techieshruti/Quiz-App-with-Timer/main/sounds/wrong.mp3');
      wrongSound.play().catch(err => console.log('Audio play failed:', err));
      
      this.highlightCorrectAnswer();
    }
    
    // Disable other buttons
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach(btn => {
      if (btn !== choiceElement && !btn.classList.contains('correct-reveal')) {
        btn.classList.add('disabled');
      }
    });
    
    this.animateQuestion();
  }
  
  highlightCorrectAnswer() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach(btn => {
      if (btn.dataset.answer.trim().toLowerCase() === this.correctAnswer.trim().toLowerCase()) {
        btn.classList.add('correct-reveal');
      }
    });
  }
  
  getNextQuestion() {
    const hasNext = this.quiz.nextQuestion();
    if (hasNext) {
      const nextQ = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQ.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();
      
      // Setup replay event listener
      const playAgainBtn = this.container.querySelector('#playAgainBtn');
      if (playAgainBtn) {
        playAgainBtn.addEventListener('click', () => {
          this.onQuizEnd();
        });
      }
    }
  }
  
  animateQuestion(duration = 500) {
    setTimeout(() => {
      const card = this.container.querySelector('.question-card');
      if (card) {
        card.classList.add('exit');
      }
      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, 1500);
  }
}

import Quiz from './quiz.js';
import Question from './question.js';

//DOM
const quizOptionsForm = document.getElementById('quizOptions');
const playerNameInput = document.getElementById('playerName');
const categoryInput = document.getElementById('categoryMenu');
const difficultyOptions = document.getElementById('difficultyOptions');
const questionsNumber = document.getElementById('questionsNumber');
const startQuizBtn = document.getElementById('startQuiz');
const questionsContainer = document.getElementById('questionsContainer');

let currentQuiz = null;

function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}

function hideLoading() {
  const loader = questionsContainer.querySelector('.loading-overlay');
  if (loader) {
    loader.remove();
  }
}

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${message}</p>
      <button class="btn-play retry-btn" id="retryQuizBtn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>
  `;
  
  const retryBtn = document.getElementById('retryQuizBtn');
  if (retryBtn) {
    retryBtn.addEventListener('click', resetToStart);
  }
}

function validateForm() {
  const value = questionsNumber.value.trim();
  if (value === '') {
    return { isValid: false, error: 'Please enter the number of questions.' };
  }
  
  const num = parseInt(value);
  if (isNaN(num) || num < 1 || num > 50) {
    return { isValid: false, error: 'Please enter a number between 1 and 50.' };
  }
  
  return { isValid: true, error: null };
}

function showFormError(message) {
  // Prevent duplicate error messages
  const existingError = quizOptionsForm.querySelector('.form-error');
  if (existingError) {
    existingError.remove();
  }
  
  const errorDiv = document.createElement('div');
  errorDiv.className = 'form-error';
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;
  
  quizOptionsForm.insertBefore(errorDiv, startQuizBtn);
  
  setTimeout(() => {
    errorDiv.style.transition = 'opacity 0.5s ease';
    errorDiv.style.opacity = '0';
    setTimeout(() => {
      if (errorDiv.parentElement) {
        errorDiv.remove();
      }
    }, 500);
  }, 3000);
}

function resetToStart() {
  questionsContainer.innerHTML = '';
  
  quizOptionsForm.reset();
  
  const categorySelect = document.getElementById('categorySelect');
  if (categorySelect) {
    categorySelect.dataset.value = '';
    const textSpan = categorySelect.querySelector('.custom-select-text');
    const iconSpan = categorySelect.querySelector('.custom-select-icon');
    if (textSpan) textSpan.textContent = 'Random Category';
    if (iconSpan) iconSpan.innerHTML = '<i class="fa-solid fa-shuffle"></i>';
    categorySelect.querySelectorAll('.custom-select-option').forEach(opt => {
      opt.classList.remove('selected');
    });
  }
  
  const difficultySelect = document.getElementById('difficultySelect');
  if (difficultySelect) {
    difficultySelect.dataset.value = 'easy';
    const textSpan = difficultySelect.querySelector('.custom-select-text');
    const iconSpan = difficultySelect.querySelector('.custom-select-icon');
    if (textSpan) textSpan.textContent = 'Easy Mode';
    if (iconSpan) iconSpan.innerHTML = '<i class="fa-solid fa-face-smile"></i>';
    difficultySelect.querySelectorAll('.custom-select-option').forEach(opt => {
      if (opt.dataset.value === 'easy') {
        opt.classList.add('selected');
      } else {
        opt.classList.remove('selected');
      }
    });
  }
  
  //form
  quizOptionsForm.classList.remove('hidden');
  currentQuiz = null;
}

async function startQuiz() {
  const validation = validateForm();
  if (!validation.isValid) {
    showFormError(validation.error);
    return;
  }
  
  const playerName = playerNameInput.value.trim() || 'Player';
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value;
  const numberOfQuestions = parseInt(questionsNumber.value);
  
  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);
  
  // Hide form and show loading
  quizOptionsForm.classList.add('hidden');
  showLoading();
  
  try {
    const questions = await currentQuiz.getQuestions();
    hideLoading();
    
    if (!questions || questions.length === 0) {
      throw new Error('No questions returned from the API.');
    }
    
    //first Question
    const firstQuestion = new Question(currentQuiz, questionsContainer, resetToStart);
    firstQuestion.displayQuestion();
    
  } catch (err) {
    hideLoading();
    showError(err.message);
  }
}

if (startQuizBtn) {
  startQuizBtn.addEventListener('click', startQuiz);
}

if (questionsNumber) {
  questionsNumber.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      startQuiz();
    }
  });
}

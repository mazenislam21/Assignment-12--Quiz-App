/**
 * ============================================
 * QUIZ CLASS
 * ============================================
 * 
 * This class manages the entire quiz game state.
 * 
 * PROPERTIES TO CREATE:
 * - category (string) - The selected category ID
 * - difficulty (string) - easy, medium, or hard
 * - numberOfQuestions (number) - How many questions
 * - playerName (string) - The player's name
 * - score (number) - Current score, starts at 0
 * - questions (array) - Questions from API, starts empty
 * - currentQuestionIndex (number) - Which question we're on, starts at 0
 * 
 * METHODS TO IMPLEMENT:
 * - constructor(category, difficulty, numberOfQuestions, playerName)
 * - async getQuestions() - Fetch questions from API
 * - buildApiUrl() - Create the API URL with parameters
 * - incrementScore() - Add 1 to score
 * - getCurrentQuestion() - Get the current question object
 * - nextQuestion() - Move to next question, return true/false
 * - isComplete() - Check if quiz is finished
 * - getScorePercentage() - Calculate percentage (0-100)
 * - saveHighScore() - Save to localStorage
 * - getHighScores() - Load from localStorage
 * - isHighScore() - Check if current score qualifies
 * - endQuiz() - Generate results screen HTML
 * 
 */


export default class Quiz {
  
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = parseInt(numberOfQuestions) || 10;
    this.playerName = playerName || 'Player';
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }
  
  async getQuestions() {
    const url = this.buildApiUrl();
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch questions from the server.');
    }
    const data = await response.json();
    if (data.response_code !== 0) {
      throw new Error('Could not retrieve questions. Try changing your category or number of questions.');
    }
    this.questions = data.results;
    return this.questions;
  }
  
  buildApiUrl() {
    const baseUrl = 'https://opentdb.com/api.php';
    const params = new URLSearchParams();
    
    params.append('amount', this.numberOfQuestions);
    
    if (this.category) {
      params.append('category', this.category);
    }
    
    if (this.difficulty) {
      params.append('difficulty', this.difficulty);
    }
    
    return `${baseUrl}?${params.toString()}`;
  }
  
  incrementScore() {
    this.score++;
  }
  
  getCurrentQuestion() {
    if (this.currentQuestionIndex >= 0 && this.currentQuestionIndex < this.questions.length) {
      return this.questions[this.currentQuestionIndex];
    }
    return null;
  }
  
  nextQuestion() {
    this.currentQuestionIndex++;
    return this.currentQuestionIndex < this.questions.length;
  }
  
  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }
  
  getScorePercentage() {
    if (this.numberOfQuestions === 0) return 0;
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }
  
  saveHighScore() {
    const highScores = this.getHighScores();
    const newScore = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toLocaleDateString()
    };
    
    highScores.push(newScore);
    highScores.sort((a, b) => b.percentage - a.percentage);
    
    const topScores = highScores.slice(0, 10);
    localStorage.setItem('quizHighScores', JSON.stringify(topScores));
  }
  
  getHighScores() {
    try {
      const saved = localStorage.getItem('quizHighScores');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error('Error reading high scores:', e);
      return [];
    }
  }
  
  isHighScore() {
    const highScores = this.getHighScores();
    if (highScores.length < 10) {
      return true;
    }
    const lowestScore = highScores[highScores.length - 1].percentage;
    return this.getScorePercentage() > lowestScore;
  }
  
  endQuiz() {
    const percentage = this.getScorePercentage();
    const qualifiedForHighScore = this.isHighScore();
    
    if (qualifiedForHighScore) {
      this.saveHighScore();
    }
    
    const highScores = this.getHighScores();
    
    let leaderboardHtml = '';
    highScores.forEach((scoreObj, index) => {
      let rankClass = '';
      if (index === 0) rankClass = 'gold';
      else if (index === 1) rankClass = 'silver';
      else if (index === 2) rankClass = 'bronze';
      
      leaderboardHtml += `
        <li class="leaderboard-item ${rankClass}">
          <span class="leaderboard-rank">#${index + 1}</span>
          <span class="leaderboard-name">${scoreObj.name}</span>
          <span class="leaderboard-score">${scoreObj.percentage}%</span>
        </li>
      `;
    });
    
    const recordBadgeHtml = qualifiedForHighScore 
      ? `<div class="new-record-badge"><i class="fa-solid fa-star"></i> New High Score!</div>` 
      : '';

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>
        
        ${recordBadgeHtml}
        
        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">
            ${leaderboardHtml}
          </ul>
        </div>
        
        <div class="action-buttons">
          <button class="btn-restart" id="playAgainBtn">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}

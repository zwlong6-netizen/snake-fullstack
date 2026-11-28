/**
 * @file: /Users/zwl/Desktop/test2/js/application/ScoreboardService.js
 * @description: 排行榜与即时得分应用服务
 */
export class ScoreboardService {
  /**
   * @param {Object} storageAdapter
   */
  constructor(storageAdapter) {
    this._storage = storageAdapter;
    this._highScore = this._storage.getHighScore();
    this._leaderboard = this._storage.getLeaderboard();
  }

  get highScore() {
    return this._highScore;
  }

  get leaderboard() {
    return [...this._leaderboard];
  }

  /**
   * 判定是否能入榜 Top 10
   * 规则：分数 > 0 且（当前不足 10 条，或分数高于第 10 名）
   * @param {number} score 
   * @returns {boolean}
   */
  isEligibleForLeaderboard(score) {
    if (score <= 0) return false;
    if (this._leaderboard.length < 10) return true;
    const lowestScore = this._leaderboard[this._leaderboard.length - 1].score;
    return score > lowestScore;
  }

  /**
   * 提交新的排行榜记录
   * @param {Object} record
   * @param {string} record.playerName 
   * @param {number} record.score 
   * @param {string} record.difficulty 
   * @returns {boolean} 是否成功入榜
   */
  submitRecord({ playerName, score, difficulty = 'normal' }) {
    if (!this.isEligibleForLeaderboard(score)) {
      return false;
    }

    const safeName = (playerName && typeof playerName === 'string' && playerName.trim())
      ? playerName.trim().slice(0, 12)
      : 'Player 1';

    const newEntry = {
      id: 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      playerName: safeName,
      score: Math.floor(score),
      difficulty,
      timestamp: Date.now()
    };

    this._leaderboard.push(newEntry);

    // 排序逻辑：得分降序；若同分，先达成者优先（timestamp 较小者优先）
    this._leaderboard.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return a.timestamp - b.timestamp;
    });

    // 严格截断 Top 10
    this._leaderboard = this._leaderboard.slice(0, 10);
    this._storage.saveLeaderboard(this._leaderboard);

    // 同步最高分
    if (score > this._highScore) {
      this._highScore = score;
      this._storage.saveHighScore(this._highScore);
    }

    return true;
  }

  /**
   * 当局刷新最高分（持久化落盘）
   * @param {number} score 
   */
  recordHighScoreIfNeeded(score) {
    if (score > this._highScore) {
      this._highScore = score;
      this._storage.saveHighScore(this._highScore);
    }
  }

  /**
   * 清空排行榜
   */
  clear() {
    this._highScore = 0;
    this._leaderboard = [];
    this._storage.clearLeaderboard();
  }
}

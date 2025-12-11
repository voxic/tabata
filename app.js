class TabataTimer {
    constructor() {
        this.workTime = 20;
        this.restTime = 10;
        this.rounds = 8;
        this.currentRound = 0;
        this.isRunning = false;
        this.isPaused = false;
        this.currentPhase = 'ready'; // 'work' or 'rest'
        this.timeRemaining = 0;
        this.intervalId = null;
        this.soundEnabled = true;
        this.wakeLock = null;
        
        this.initializeElements();
        this.initializeAudio();
        this.initializeWakeLock();
        this.bindEvents();
        this.loadSettings();
    }

    initializeElements() {
        this.timeDisplay = document.getElementById('time');
        this.phaseDisplay = document.getElementById('phase');
        this.currentRoundDisplay = document.getElementById('currentRound');
        this.totalRoundsDisplay = document.getElementById('totalRounds');
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.workTimeInput = document.getElementById('workTime');
        this.restTimeInput = document.getElementById('restTime');
        this.roundsInput = document.getElementById('rounds');
        this.soundEnabledInput = document.getElementById('soundEnabled');
        this.progressCircle = document.querySelector('.progress-ring-circle');
        this.timeCircle = document.querySelector('.time-circle');
    }

    initializeAudio() {
        // Create audio context for beep sounds
        this.audioContext = null;
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Audio context not supported');
        }
    }

    async initializeWakeLock() {
        // Check if Wake Lock API is supported
        if ('wakeLock' in navigator) {
            // Handle visibility change - reacquire wake lock if page becomes visible again
            document.addEventListener('visibilitychange', async () => {
                if (this.isRunning && document.visibilityState === 'visible' && !this.wakeLock) {
                    await this.requestWakeLock();
                }
            });
        }
    }

    async requestWakeLock() {
        if ('wakeLock' in navigator) {
            try {
                this.wakeLock = await navigator.wakeLock.request('screen');
                // Handle wake lock release (e.g., when screen is locked manually)
                this.wakeLock.addEventListener('release', () => {
                    // Wake lock was released, but we'll try to reacquire if timer is still running
                });
            } catch (err) {
                // Wake lock request failed - usually means user denied permission or feature not available
                console.warn('Wake Lock request failed:', err);
            }
        }
    }

    releaseWakeLock() {
        if (this.wakeLock) {
            this.wakeLock.release().then(() => {
                this.wakeLock = null;
            }).catch(err => {
                console.warn('Wake Lock release failed:', err);
                this.wakeLock = null;
            });
        }
    }

    bindEvents() {
        this.startBtn.addEventListener('click', () => this.start());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.resetBtn.addEventListener('click', () => this.reset());
        
        this.workTimeInput.addEventListener('change', () => this.updateSettings());
        this.restTimeInput.addEventListener('change', () => this.updateSettings());
        this.roundsInput.addEventListener('change', () => this.updateSettings());
        this.soundEnabledInput.addEventListener('change', () => {
            this.soundEnabled = this.soundEnabledInput.checked;
            this.saveSettings();
        });

        // Prevent settings changes during timer
        [this.workTimeInput, this.restTimeInput, this.roundsInput].forEach(input => {
            input.addEventListener('change', () => {
                if (this.isRunning) {
                    input.value = input === this.workTimeInput ? this.workTime : 
                                 input === this.restTimeInput ? this.restTime : this.rounds;
                }
            });
        });
    }

    loadSettings() {
        const saved = localStorage.getItem('tabataSettings');
        if (saved) {
            const settings = JSON.parse(saved);
            this.workTime = settings.workTime || 20;
            this.restTime = settings.restTime || 10;
            this.rounds = settings.rounds || 8;
            this.soundEnabled = settings.soundEnabled !== undefined ? settings.soundEnabled : true;
            
            this.workTimeInput.value = this.workTime;
            this.restTimeInput.value = this.restTime;
            this.roundsInput.value = this.rounds;
            this.soundEnabledInput.checked = this.soundEnabled;
        }
        
        this.totalRoundsDisplay.textContent = this.rounds;
        this.updateDisplay();
    }

    saveSettings() {
        const settings = {
            workTime: this.workTime,
            restTime: this.restTime,
            rounds: this.rounds,
            soundEnabled: this.soundEnabled
        };
        localStorage.setItem('tabataSettings', JSON.stringify(settings));
    }

    updateSettings() {
        if (this.isRunning) return;
        
        this.workTime = parseInt(this.workTimeInput.value) || 20;
        this.restTime = parseInt(this.restTimeInput.value) || 10;
        this.rounds = parseInt(this.roundsInput.value) || 8;
        this.totalRoundsDisplay.textContent = this.rounds;
        this.saveSettings();
        this.reset();
    }

    async start() {
        if (this.isRunning) return;
        
        if (this.isPaused) {
            this.isPaused = false;
        } else {
            // Starting fresh
            this.currentRound = 0;
            this.currentPhase = 'work';
            this.timeRemaining = this.workTime;
        }
        
        this.isRunning = true;
        this.startBtn.style.display = 'none';
        this.pauseBtn.style.display = 'block';
        
        // Request wake lock to keep screen awake
        await this.requestWakeLock();
        
        this.updateDisplay();
        this.playBeep();
        
        this.intervalId = setInterval(() => {
            this.tick();
        }, 100);
    }

    pause() {
        if (!this.isRunning) return;
        
        this.isRunning = false;
        this.isPaused = true;
        this.startBtn.style.display = 'block';
        this.pauseBtn.style.display = 'none';
        
        // Release wake lock when paused
        this.releaseWakeLock();
        
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    reset() {
        this.isRunning = false;
        this.isPaused = false;
        this.currentRound = 0;
        this.currentPhase = 'ready';
        this.timeRemaining = 0;
        
        this.startBtn.style.display = 'block';
        this.pauseBtn.style.display = 'none';
        
        // Release wake lock when reset
        this.releaseWakeLock();
        
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        
        this.updateDisplay();
    }

    tick() {
        this.timeRemaining -= 0.1;
        
        if (this.timeRemaining <= 0) {
            this.timeRemaining = 0;
            this.nextPhase();
        }
        
        this.updateDisplay();
    }

    nextPhase() {
        if (this.currentPhase === 'work') {
            // Finished work, start rest
            this.currentPhase = 'rest';
            this.timeRemaining = this.restTime;
            this.playBeep();
            this.timeCircle.classList.add('pulse');
            setTimeout(() => this.timeCircle.classList.remove('pulse'), 300);
        } else if (this.currentPhase === 'rest') {
            // Finished rest, start next round or finish
            this.currentRound++;
            if (this.currentRound >= this.rounds) {
                this.complete();
                return;
            }
            this.currentPhase = 'work';
            this.timeRemaining = this.workTime;
            this.playBeep();
            this.timeCircle.classList.add('pulse');
            setTimeout(() => this.timeCircle.classList.remove('pulse'), 300);
        }
    }

    complete() {
        this.isRunning = false;
        this.currentPhase = 'complete';
        this.timeRemaining = 0;
        this.startBtn.style.display = 'block';
        this.pauseBtn.style.display = 'none';
        
        // Release wake lock when complete
        this.releaseWakeLock();
        
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        
        this.playCompletionSound();
        this.updateDisplay();
        
        // Show completion message
        setTimeout(() => {
            alert('🎉 Tabata Complete! Great work!');
            this.reset();
        }, 500);
    }

    updateDisplay() {
        const seconds = Math.ceil(this.timeRemaining);
        const minutes = Math.floor(seconds / 60);
        const displaySeconds = seconds % 60;
        this.timeDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(displaySeconds).padStart(2, '0')}`;
        
        // Update phase display
        if (this.currentPhase === 'work') {
            this.phaseDisplay.textContent = 'Work';
            this.progressCircle.classList.remove('rest');
            this.progressCircle.classList.add('work');
        } else if (this.currentPhase === 'rest') {
            this.phaseDisplay.textContent = 'Rest';
            this.progressCircle.classList.remove('work');
            this.progressCircle.classList.add('rest');
        } else if (this.currentPhase === 'complete') {
            this.phaseDisplay.textContent = 'Complete!';
        } else {
            this.phaseDisplay.textContent = 'Ready';
            this.progressCircle.classList.remove('work', 'rest');
        }
        
        // Update round display
        this.currentRoundDisplay.textContent = this.currentRound;
        
        // Update progress circle
        const totalTime = this.currentPhase === 'work' ? this.workTime : this.restTime;
        const progress = totalTime > 0 ? (totalTime - this.timeRemaining) / totalTime : 0;
        const circumference = 2 * Math.PI * 130; // radius = 130
        const offset = circumference - (progress * circumference);
        this.progressCircle.style.strokeDashoffset = offset;
        
        // Play beep at 3, 2, 1 seconds
        if (this.isRunning && seconds > 0 && seconds <= 3 && Math.abs(this.timeRemaining - seconds) < 0.15) {
            this.playBeep();
        }
    }

    playBeep(frequency = 800, duration = 100) {
        if (!this.soundEnabled || !this.audioContext) return;
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration / 1000);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration / 1000);
        } catch (e) {
            console.warn('Could not play beep sound:', e);
        }
    }

    playCompletionSound() {
        if (!this.soundEnabled || !this.audioContext) return;
        
        try {
            // Play a sequence of beeps for completion
            [800, 1000, 1200].forEach((freq, index) => {
                setTimeout(() => {
                    this.playBeep(freq, 200);
                }, index * 150);
            });
        } catch (e) {
            console.warn('Could not play completion sound:', e);
        }
    }
}

// Initialize timer when page loads
document.addEventListener('DOMContentLoaded', () => {
    new TabataTimer();
    
    // Prevent zoom on double tap (mobile)
    let lastTouchEnd = 0;
    document.addEventListener('touchend', (event) => {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) {
            event.preventDefault();
        }
        lastTouchEnd = now;
    }, false);
});


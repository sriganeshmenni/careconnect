// Save this file as script.js

// Dark Mode Toggle
function toggleDarkMode() {
  document.body.classList.toggle('dark-mode');
  if (document.body.classList.contains('dark-mode')) {
    document.body.style.background = 'black';
  } else {
    document.body.style.background = '';
  }
}

// Voice Assistant
function startVoiceAssistant() {
  const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
  recognition.onstart = function() {
    alert('Listening... Speak now!');
  };
  recognition.onresult = function(event) {
    const voiceInput = event.results[0][0].transcript.toLowerCase();
    alert('You said: ' + voiceInput);
    processVoiceCommand(voiceInput);
  };
  recognition.start();
}

function processVoiceCommand(command) {
  if (command.includes('diet plan')) {
    window.location.href = 'smart_diet.html';
  } else if (command.includes('fitness')) {
    window.location.href = 'fitness_coaching.html';
  } else if (command.includes('track health')) {
    window.location.href = 'health_tracking.html';
  } else {
    alert('Command not recognized! Try again.');
  }
}

// Live Particle Background
particlesJS('particles-js', {
  particles: {
    number: { value: 80 },
    color: { value: '#00ffff' },
    shape: { type: 'circle' },
    opacity: { value: 0.7 },
    size: { value: 3 },
    move: { speed: 2 }
  }
});

// Animated Button Effect
document.querySelectorAll('.neon-button').forEach(button => {
  button.addEventListener('mouseover', () => {
    button.style.transform = 'scale(1.1)';
  });
  button.addEventListener('mouseout', () => {
    button.style.transform = 'scale(1)';
  });
});

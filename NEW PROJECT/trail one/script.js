// script.js

function toggleDarkMode() {
  document.body.classList.toggle("dark-mode");
}

function startVoiceAssistant() {
  const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
  recognition.lang = 'en-US';
  recognition.start();

  recognition.onresult = function (event) {
    const command = event.results[0][0].transcript.toLowerCase();
    if (command.includes("diet")) {
      window.location.href = "smart_diet.html";
    } else if (command.includes("fitness")) {
      window.location.href = "fitness_coaching.html";
    } else if (command.includes("track")) {
      window.location.href = "health_tracking.html";
    } else {
      alert("Sorry, I didn’t catch that. Try saying diet, fitness, or track.");
    }
  };
}

// Anime.js Animations
window.onload = () => {
  anime({
    targets: '.hero h2',
    translateX: [-300, 0],
    opacity: [0, 1],
    duration: 1200,
    easing: 'easeOutExpo'
  });
};

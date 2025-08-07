// Save this file as script.js

document.addEventListener("DOMContentLoaded", function () {
  console.log("Care Connect Loaded Successfully! 🚀");

  // Toggle Dark Mode Function
  function toggleDarkMode() {
      document.body.classList.toggle("dark-mode");
  }

  // AI Health Tips Generator
  const healthTips = [
      "Stay hydrated – drink at least 8 glasses of water daily!",
      "Eat more greens for better digestion and heart health.",
      "Exercise for at least 30 minutes every day!",
      "Get 7-8 hours of sleep for better brain function.",
      "Stretching helps prevent injuries – do it daily!",
      "Reduce screen time to improve sleep quality!",
      "Take deep breaths to reduce stress and anxiety.",
      "Avoid processed foods for a healthier lifestyle.",
  ];

  function generateHealthTip() {
      const tipIndex = Math.floor(Math.random() * healthTips.length);
      document.getElementById("health-tips").innerHTML = `<p>${healthTips[tipIndex]}</p>`;
  }

  // AI Voice Assistant
  function startVoiceAssistant() {
      const msg = new SpeechSynthesisUtterance();
      msg.text = "Hello! Welcome to Care Connect. How can I assist you with your health today?";
      window.speechSynthesis.speak(msg);
  }

  // Live Health Data Visualization
  const ctx = document.getElementById("healthChart").getContext("2d");
  new Chart(ctx, {
      type: "line",
      data: {
          labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          datasets: [{
              label: "Heart Rate (BPM)",
              data: [72, 75, 78, 80, 77, 74, 73],
              borderColor: "#00ff99",
              backgroundColor: "rgba(0,255,153,0.2)",
              fill: true,
              tension: 0.4,
          }]
      }
  });

  // Heart Game Logic
  const canvas = document.getElementById("heartGameCanvas");
  const ctxGame = canvas.getContext("2d");

  let heart = { x: 50, y: 50, radius: 20, velocityY: 0, gravity: 0.5 };

  function drawHeart() {
      ctxGame.clearRect(0, 0, canvas.width, canvas.height);
      ctxGame.fillStyle = "red";
      ctxGame.beginPath();
      ctxGame.arc(heart.x, heart.y, heart.radius, 0, Math.PI * 2);
      ctxGame.fill();
  }

  function updateHeart() {
      heart.velocityY += heart.gravity;
      heart.y += heart.velocityY;
      if (heart.y + heart.radius > canvas.height) {
          heart.y = canvas.height - heart.radius;
          heart.velocityY = 0;
      }
      drawHeart();
      requestAnimationFrame(updateHeart);
  }

  function startHeartGame() {
      heart.velocityY = -10;
  }

  canvas.addEventListener("click", startHeartGame);
  updateHeart();

  // Smooth Scrolling Function
  function scrollToSection(sectionID) {
      document.getElementById(sectionID).scrollIntoView({ behavior: "smooth" });
  }

  // Global access to functions
  window.toggleDarkMode = toggleDarkMode;
  window.generateHealthTip = generateHealthTip;
  window.startVoiceAssistant = startVoiceAssistant;
  window.startHeartGame = startHeartGame;
  window.scrollToSection = scrollToSection;
});

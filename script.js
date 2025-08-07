// Function to navigate to other pages
function navigateTo(page) {
  window.location.href = page; // Redirect to the selected page
}

// Open Personal Assistant Modal
function openPersonalAssistant() {
  document.getElementById('assistantModal').style.display = 'flex';
}

// Close Personal Assistant Modal
function closePersonalAssistant() {
  document.getElementById('assistantModal').style.display = 'none';
}

// AI Chatbot Responses
function handleAssistantQuery() {
  const userInput = document.getElementById('userInput').value.toLowerCase();
  const responseElement = document.getElementById('assistantResponse');

  let response;
  if (userInput.includes("reminder")) {
    response = "Sure! Let me set up a reminder for you. What time should I remind you?";
  } else if (userInput.includes("diet")) {
    response = "A balanced diet is key! Would you like a suggestion for breakfast, lunch, or dinner?";
  } else if (userInput.includes("fitness")) {
    response = "Keep moving! How about a 30-minute walk or a quick workout session?";
  } else {
    response = "I'm here to assist with your tasks, health, or fitness. Please ask something specific!";
  }

  responseElement.innerHTML = response;
  document.getElementById('userInput').value = ""; // Clear input
}

// Handle Enter key for chatbot input
function handleEnter(event) {
  if (event.key === "Enter") {
    handleAssistantQuery();
  }
}
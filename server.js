require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// JSON file path for data storage
const DATA_FILE = path.join(__dirname, 'feedback.json');

// Ensure feedback.json exists
if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([]));
}

app.post('/submit-feedback', async (req, res) => {
    try {
        const { name, email, rating, experience } = req.body;

        // Validation
        if (!name || !email || !rating) {
            return res.status(400).json({ error: 'Name, email, and rating are required fields.' });
        }

        const newFeedback = {
            id: Date.now().toString(),
            name,
            email,
            rating,
            experience: experience || '',
            timestamp: new Date().toISOString()
        };

        // Save to local JSON file
        const feedbackData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        feedbackData.push(newFeedback);
        fs.writeFileSync(DATA_FILE, JSON.stringify(feedbackData, null, 2));

        // Send to Telegram
        if (process.env.BOT_TOKEN && process.env.CHAT_ID) {
            const telegramMessage = `
New Feedback Received:
Name: ${name}
Email: ${email}
Rating: ${rating}
Experience: ${experience || 'N/A'}
            `.trim();

            const telegramUrl = `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`;
            
            try {
                await axios.post(telegramUrl, {
                    chat_id: process.env.CHAT_ID,
                    text: telegramMessage
                });
                console.log('Message sent to Telegram successfully.');
            } catch (telegramError) {
                console.error('Failed to send message to Telegram:', telegramError.message);
                // We don't fail the request if Telegram sending fails, we just log it
            }
        } else {
            console.warn('BOT_TOKEN or CHAT_ID is not configured. Skipping Telegram notification.');
        }

        res.status(200).json({ message: 'Feedback submitted successfully', data: newFeedback });

    } catch (error) {
        console.error('Error processing feedback:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

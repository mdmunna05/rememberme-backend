require('dotenv').config();
const express = require('express');
const cors = require('cors');
const gmailRoutes = require('./routes/gmailRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/api', gmailRoutes);

app.get('/', (req, res) => {
  res.send('RememberMe Backend is running.');
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

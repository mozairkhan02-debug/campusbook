const { createApp } = require('./src/app');

const port = process.env.PORT || 3000;
const app = createApp();
app.listen(port, () => console.log(`CampusBook running on http://localhost:${port}`));

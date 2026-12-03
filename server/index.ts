import express from 'express';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { seedDatabase } from './seed';
import { attachUser } from './auth';
import { recipesRouter } from './routes/recipes';
import { authRouter } from './routes/auth';
import { communityRouter } from './routes/community';
import { mealPlanRouter } from './routes/mealPlan';
import { shareRecipeRouter } from './routes/shareRecipe';



seedDatabase();

const app = express();


app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(attachUser);
app.use('/api', mealPlanRouter);
app.use('/api', shareRecipeRouter);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'pantryplate-api' });
});

app.use('/api', recipesRouter);
app.use('/api', authRouter);
app.use('/api', communityRouter);

const distDir = path.resolve(process.cwd(), 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*path}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 3001;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`PantryPlate API running on port ${PORT}`);
});

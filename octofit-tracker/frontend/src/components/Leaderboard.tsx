import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => active && setLeaderboard(data.leaderboard))
      .catch((cause: unknown) => active && setError(cause instanceof Error ? cause.message : 'Unable to load leaderboard'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals.">
      {loading && <p role="status">Loading leaderboard...</p>}
      {!loading && error && <p role="alert">Unable to load leaderboard: {error}</p>}
      {!loading && !error && leaderboard.length === 0 && <p>No leaderboard rankings available.</p>}
      {!loading && !error && leaderboard.map((entry) => (
        <p key={`${entry.rank}-${entry.teamName}`}>{entry.rank}. {entry.teamName} - {entry.totalPoints} points</p>
      ))}
    </CapabilityCard>
  );
}

import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Team = { name: string; mascot?: string; members?: unknown[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => active && setTeams(data.teams))
      .catch((cause: unknown) => active && setError(cause instanceof Error ? cause.message : 'Unable to load teams'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members.">
      {loading && <p role="status">Loading teams...</p>}
      {!loading && error && <p role="alert">Unable to load teams: {error}</p>}
      {!loading && !error && teams.length === 0 && <p>No teams found.</p>}
      {!loading && !error && teams.map((team, index) => (
        <p key={index}>{team.name}{team.mascot ? ` - ${team.mascot}` : ''}</p>
      ))}
    </CapabilityCard>
  );
}

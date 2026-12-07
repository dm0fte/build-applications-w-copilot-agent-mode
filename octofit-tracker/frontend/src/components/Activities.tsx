import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Activity = { type: string; minutes?: number; points?: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => active && setActivities(data.activities))
      .catch((cause: unknown) => active && setError(cause instanceof Error ? cause.message : 'Unable to load activities'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points.">
      {loading && <p role="status">Loading activities...</p>}
      {!loading && error && <p role="alert">Unable to load activities: {error}</p>}
      {!loading && !error && activities.length === 0 && <p>No activities recorded.</p>}
      {!loading && !error && activities.map((activity, index) => (
        <p key={index}>{activity.type}{activity.minutes !== undefined ? ` - ${activity.minutes} minutes` : ''}{activity.points !== undefined ? ` - ${activity.points} points` : ''}</p>
      ))}
    </CapabilityCard>
  );
}

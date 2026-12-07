import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string) {
  return Object.assign(new Error(message), { status: 404 });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  const input = (_input ?? {}) as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (typeof input.userId !== 'string' || typeof input.teamId !== 'string') {
    throw badRequest('userId and teamId are required');
  }
  if (!mongoose.isValidObjectId(input.userId) || !mongoose.isValidObjectId(input.teamId)) {
    throw badRequest('Invalid userId or teamId');
  }
  if (typeof input.type !== 'string' || input.type.trim().length === 0) {
    throw badRequest('type is required');
  }
  if (typeof input.minutes !== 'number' || !Number.isFinite(input.minutes) || input.minutes < 1) {
    throw badRequest('minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(input.userId).lean(),
    Team.findById(input.teamId).lean(),
  ]);
  if (!user) throw notFound('User not found');
  if (!team) throw notFound('Team not found');

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: input.type.trim(),
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  const input = (_input ?? {}) as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof input.name !== 'string' || input.name.trim().length === 0) {
    throw badRequest('Team name is required');
  }
  if (typeof input.mascot !== 'string' || input.mascot.trim().length === 0) {
    throw badRequest('Team mascot is required');
  }

  let memberIds: mongoose.Types.ObjectId[] = [];
  if (input.members !== undefined) {
    if (!Array.isArray(input.members)) throw badRequest('members must be an array');
    for (const member of input.members) {
      if (typeof member !== 'string' || !mongoose.isValidObjectId(member)) {
        throw badRequest('Invalid team member ID');
      }
      memberIds.push(new mongoose.Types.ObjectId(member));
    }
  }
  if (memberIds.length > 0) {
    const count = await User.countDocuments({ _id: { $in: memberIds } });
    if (count !== memberIds.length) throw notFound('One or more team members were not found');
  }

  const team = await Team.create({
    name: input.name.trim(),
    mascot: input.mascot.trim(),
    members: memberIds,
  });
  if (memberIds.length > 0) {
    await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  }
  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map((entry) => entry._id) } }).lean();
  const ranked = totals
    .map((entry) => ({
      teamName: teams.find((team) => team._id.toString() === entry._id.toString())?.name ?? 'Unknown team',
      totalPoints: entry.totalPoints,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  return ranked;
}

export async function suggestWorkouts(_userEmail: string) {
  const user = await User.findOne({ email: _userEmail.trim().toLowerCase() }).lean();
  if (!user) throw notFound('User not found');

  const activities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(10)
    .lean();
  const counts = new Map<string, number>();
  for (const activity of activities) {
    counts.set(activity.type, (counts.get(activity.type) ?? 0) + 1);
  }
  const recentType = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const focus = recentType === 'run' ? 'endurance'
    : recentType === 'strength' ? 'strength'
    : recentType === 'cycle' ? 'endurance'
    : user.fitnessGoal;

  const suggestions = await Workout.find({ focus }).lean();
  if (suggestions.length === 0) {
    const fallback = await Workout.find().sort({ title: 1 }).lean();
    if (fallback.length === 0) return [];
    return fallback.map((workout) => ({
      ...workout,
      reason: `Based on your recent ${recentType ?? user.fitnessGoal} activity and fitness goal.`,
    }));
  }
  return suggestions.map((workout) => ({
    ...workout,
    reason: recentType
      ? `Based on your recent ${recentType} activity, this ${focus} workout matches your pattern.`
      : `Based on your ${focus} fitness goal, this workout is a good match.`,
  }));
}

export { User };

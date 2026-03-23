import { useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Badge, Button, Card, Group, Select, Stack, Text } from '@mantine/core';
import { IconMapPin, IconSearch, IconTrophy } from '@tabler/icons-react';
import { analyzeMatch, fetchCompetitions, fetchUpcomingMatches } from '../services/api.js';

function formatMatchLabel(match) {
  const when = match?.utcDate ? new Date(match.utcDate) : null;
  const whenLabel = when ? when.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'TBD';
  const home = match?.homeTeam?.name || 'Home';
  const away = match?.awayTeam?.name || 'Away';
  return `${home} vs ${away} — ${whenLabel}`;
}

function TeamChip({ team }) {
  return (
    <Group gap={10} wrap="nowrap">
      <Avatar src={team?.crest || null} radius="xl" size={28}>
        {(team?.name || '?').slice(0, 1)}
      </Avatar>
      <Text fw={700} size="sm" lineClamp={1}>{team?.shortName || team?.name || 'Team'}</Text>
    </Group>
  );
}

export default function MatchForm({ onResult }) {
  const [competitions, setCompetitions] = useState([]);
  const [competitionId, setCompetitionId] = useState('');
  const [matches, setMatches] = useState([]);
  const [matchId, setMatchId] = useState('');

  const [loading, setLoading] = useState(false);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [error, setError] = useState('');

  const selectedMatch = useMemo(
    () => matches.find((m) => String(m.id) === String(matchId)) || null,
    [matches, matchId],
  );

  const competitionOptions = useMemo(
    () =>
      competitions.map((c) => ({
        value: String(c.id),
        label: c.name,
        emblem: c.emblem || null,
      })),
    [competitions],
  );

  const matchOptions = useMemo(
    () => matches.map((m) => ({ value: String(m.id), label: formatMatchLabel(m) })),
    [matches],
  );

  const selectedCompetition = useMemo(
    () => competitions.find((c) => String(c.id) === String(competitionId)) || null,
    [competitions, competitionId],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setError('');
        const comps = await fetchCompetitions();
        if (!cancelled) {
          setCompetitions(comps);
          if (comps.length) setCompetitionId(String(comps[0].id));
        }
      } catch (e) {
        if (!cancelled) setError(e?.response?.data?.error || e?.message || 'Failed to load competitions');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!competitionId) return;
    let cancelled = false;
    (async () => {
      try {
        setError('');
        setLoadingMatches(true);
        setMatches([]);
        setMatchId('');
        const list = await fetchUpcomingMatches(competitionId);
        if (!cancelled) {
          setMatches(list);
          if (list.length) setMatchId(String(list[0].id));
        }
      } catch (e) {
        if (!cancelled) setError(e?.response?.data?.error || e?.message || 'Failed to load matches');
      } finally {
        if (!cancelled) setLoadingMatches(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [competitionId]);

  async function onAnalyze() {
    if (!matchId) return;
    setLoading(true);
    setError('');
    try {
      const result = await analyzeMatch(matchId);
      onResult(result);
    } catch (e) {
      setError(e?.response?.data?.error || e?.message || 'Analysis failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card withBorder radius="lg" p="lg" className="glass">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap={10}>
            <IconTrophy size={18} />
            <Text fw={700}>Pick an upcoming match</Text>
          </Group>
          <Text c="dimmed" size="sm">
            {selectedMatch?.competition?.name ? selectedMatch.competition.name : 'Football-Data.org'}
            {matches.length ? ` • ${matches.length} upcoming` : ''}
          </Text>
        </Group>

        <Group grow align="flex-end" wrap="wrap">
          <Select
            label="League"
            placeholder="Choose a league"
            value={competitionId}
            onChange={(v) => setCompetitionId(v || '')}
            data={competitionOptions}
            searchable
            leftSection={
              selectedCompetition?.emblem ? (
                <Avatar src={selectedCompetition.emblem} radius="xl" size={20} className="league-emblem" />
              ) : null
            }
            renderOption={({ option }) => (
              <Group gap={10} wrap="nowrap">
                <Avatar src={option.emblem || null} radius="xl" size={22} className="league-emblem">
                  {(option.label || '?').slice(0, 1)}
                </Avatar>
                <Text size="sm" fw={600} lineClamp={1}>
                  {option.label}
                </Text>
              </Group>
            )}
            nothingFoundMessage="No leagues"
          />

          <Select
            label="Match"
            placeholder={loadingMatches ? 'Loading matches…' : 'Choose a match'}
            value={matchId}
            onChange={(v) => setMatchId(v || '')}
            data={matchOptions}
            searchable
            disabled={loadingMatches || !matches.length}
            leftSection={<IconSearch size={16} />}
            nothingFoundMessage="No upcoming matches"
          />
        </Group>

        <Group justify="space-between" align="center" wrap="wrap">
          <Button size="md" onClick={onAnalyze} loading={loading} disabled={!matchId}>
            Analyze
          </Button>
          <Text c="dimmed" size="sm">
            Win probability • predicted score • key insights
          </Text>
        </Group>

        {selectedMatch && (
          <Card withBorder radius="md" p="md" className="glass">
            <Stack gap={10}>
              <Group justify="space-between" wrap="wrap">
                <Group gap={12} wrap="wrap">
                  <TeamChip team={selectedMatch.homeTeam} />
                  <Badge variant="light" color="gray">vs</Badge>
                  <TeamChip team={selectedMatch.awayTeam} />
                </Group>
                <Text c="dimmed" size="sm">
                  {selectedMatch.utcDate
                    ? new Date(selectedMatch.utcDate).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })
                    : 'Kickoff TBD'}
                </Text>
              </Group>

              <Group justify="space-between" wrap="wrap">
                <Text c="dimmed" size="sm">
                  {selectedMatch.stage ? `${selectedMatch.stage}` : 'Match'}
                  {selectedMatch.matchday ? ` • MD ${selectedMatch.matchday}` : ''}
                  {selectedMatch.group ? ` • ${selectedMatch.group}` : ''}
                </Text>
                {selectedMatch.venue && (
                  <Group gap={6}>
                    <IconMapPin size={14} />
                    <Text c="dimmed" size="sm">{selectedMatch.venue}</Text>
                  </Group>
                )}
              </Group>
            </Stack>
          </Card>
        )}

        {error && (
          <Alert color="red" title="Request failed" variant="light">
            {error}
          </Alert>
        )}
      </Stack>
    </Card>
  );
}

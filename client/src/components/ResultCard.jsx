import { useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  Avatar,
  Badge,
  Button,
  Card,
  CopyButton,
  Divider,
  Group,
  List,
  Progress,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconBallFootball,
  IconChevronLeft,
  IconCopy,
  IconLink,
  IconListDetails,
  IconShieldCheck,
  IconSoccerField,
  IconTrophy,
} from '@tabler/icons-react';

function safeNumber(n, fallback = 0) {
  return Number.isFinite(n) ? n : fallback;
}

function formatCountdown(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function OutcomeBadge({ outcome }) {
  const o = outcome || '?';
  const color = o === 'W' ? 'green' : o === 'D' ? 'gray' : o === 'L' ? 'red' : 'dark';
  return (
    <Badge size="sm" variant="light" color={color}>
      {o}
    </Badge>
  );
}

function TeamLine({ team }) {
  return (
    <Group gap={10} wrap="nowrap">
      <Avatar src={team?.crest || null} radius="xl" size={26}>
        {(team?.name || '?').slice(0, 1)}
      </Avatar>
      <Text fw={700} size="sm" lineClamp={1}>
        {team?.shortName || team?.name || 'Team'}
      </Text>
    </Group>
  );
}

export default function ResultCard({ result, onReset }) {
  const [accordionValue, setAccordionValue] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  const title = useMemo(() => {
    const home = result?.match?.homeTeam?.name || 'Home';
    const away = result?.match?.awayTeam?.name || 'Away';
    return `${home} vs ${away}`;
  }, [result]);

  const when = result?.match?.utcDate
    ? new Date(result.match.utcDate).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })
    : null;

  const kickoffMs = result?.match?.utcDate ? new Date(result.match.utcDate).getTime() : null;
  const countdown = kickoffMs ? formatCountdown(kickoffMs - now) : null;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const homeTeam = result?.match?.homeTeam?.name || 'Home';
  const awayTeam = result?.match?.awayTeam?.name || 'Away';
  const pHome = safeNumber(result?.winProbability?.home);
  const pDraw = safeNumber(result?.winProbability?.draw);
  const pAway = safeNumber(result?.winProbability?.away);

  const shareUrl = useMemo(() => {
    try {
      const url = new URL(window.location.href);
      if (result?.match?.id) url.searchParams.set('matchId', String(result.match.id));
      return url.toString();
    } catch {
      return '';
    }
  }, [result]);

  useEffect(() => {
    if (!kickoffMs) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [kickoffMs]);

  return (
    <Card withBorder radius="lg" p="lg" className="glass">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="wrap">
          <Stack gap={2}>
            <Group gap={10}>
              <IconBallFootball size={18} />
              <Title order={3} style={{ letterSpacing: -0.4 }}>{title}</Title>
            </Group>
            <Group gap={10} wrap="wrap">
              {when && <Text c="dimmed" size="sm">{when} {tz ? `(${tz})` : ''}</Text>}
              {countdown && (
                <Badge variant="light" color="green">
                  Kickoff in {countdown}
                </Badge>
              )}
            </Group>
          </Stack>
          <Group gap={8}>
            <CopyButton value={shareUrl} timeout={1500}>
              {({ copied, copy }) => (
                <Button
                  variant="light"
                  color={copied ? 'green' : 'gray'}
                  leftSection={copied ? <IconLink size={16} /> : <IconCopy size={16} />}
                  onClick={copy}
                >
                  {copied ? 'Link copied' : 'Copy link'}
                </Button>
              )}
            </CopyButton>
            <Button variant="subtle" leftSection={<IconChevronLeft size={16} />} onClick={onReset}>
              New match
            </Button>
          </Group>
        </Group>

        <Card withBorder radius="md" p="md" className="glass">
          <Group justify="space-between" wrap="wrap">
            <Group gap={12} wrap="wrap">
              <TeamLine team={result?.match?.homeTeam} />
              <Badge variant="light" color="gray">vs</Badge>
              <TeamLine team={result?.match?.awayTeam} />
            </Group>
            <Group gap={10} wrap="wrap">
              {result?.match?.competition?.emblem && (
                <Avatar
                  src={result.match.competition.emblem}
                  radius="xl"
                  size={40}
                  className="league-emblem"
                />
              )}
              <Text c="dimmed" size="sm">
                {result?.match?.competition?.name || 'Competition'}
                {result?.match?.matchday ? ` • MD ${result.match.matchday}` : ''}
                {result?.match?.stage ? ` • ${result.match.stage}` : ''}
                {result?.match?.group ? ` • ${result.match.group}` : ''}
              </Text>
            </Group>
          </Group>

          <Group justify="space-between" mt={10} wrap="wrap">
            <Group gap={8}>
              <IconSoccerField size={16} />
              <Text c="dimmed" size="sm">{result?.match?.venue || 'Venue TBD'}</Text>
            </Group>
            <Text c="dimmed" size="sm">
              Referees: {(result?.match?.referees || []).map((r) => r.name).filter(Boolean).join(', ') || 'TBD'}
            </Text>
          </Group>
        </Card>

        <Divider />

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Card withBorder radius="md" p="md" className="glass">
            <Stack gap="sm">
              <Group justify="space-between">
                <Text fw={700}>Win probability</Text>
                <Badge variant="light" color="green">Model</Badge>
              </Group>

              <Stack gap={10}>
                <Group justify="space-between">
                  <Text size="sm">{homeTeam}</Text>
                  <Text size="sm" fw={700}>{pHome}%</Text>
                </Group>
                <Progress value={pHome} color="green" radius="xl" />

                <Group justify="space-between">
                  <Text size="sm">Draw</Text>
                  <Text size="sm" fw={700}>{pDraw}%</Text>
                </Group>
                <Progress value={pDraw} color="gray" radius="xl" />

                <Group justify="space-between">
                  <Text size="sm">{awayTeam}</Text>
                  <Text size="sm" fw={700}>{pAway}%</Text>
                </Group>
                <Progress value={pAway} color="teal" radius="xl" />
              </Stack>
            </Stack>
          </Card>

          <Card withBorder radius="md" p="md" className="glass">
            <Stack gap="sm">
              <Group justify="space-between" wrap="wrap">
                <Text fw={700}>Predicted score</Text>
                <Badge className="score-badge" variant="light" color="gray">
                  xG-based
                </Badge>
              </Group>

              <Group justify="space-between" align="center" wrap="nowrap">
                <Stack gap={8} align="center" style={{ width: '42%' }}>
                  <Avatar src={result?.match?.homeTeam?.crest || null} radius="xl" size={44}>
                    {(homeTeam || '?').slice(0, 1)}
                  </Avatar>
                  <Title order={1} style={{ lineHeight: 1 }}>
                    {result?.predictedScore?.home ?? '—'}
                  </Title>
                  <Text c="dimmed" size="sm" ta="center" lineClamp={1}>
                    {homeTeam}
                  </Text>
                </Stack>

                <Text c="dimmed" fw={900} size="xl">
                  –
                </Text>

                <Stack gap={8} align="center" style={{ width: '42%' }}>
                  <Avatar src={result?.match?.awayTeam?.crest || null} radius="xl" size={44}>
                    {(awayTeam || '?').slice(0, 1)}
                  </Avatar>
                  <Title order={1} style={{ lineHeight: 1 }}>
                    {result?.predictedScore?.away ?? '—'}
                  </Title>
                  <Text c="dimmed" size="sm" ta="center" lineClamp={1}>
                    {awayTeam}
                  </Text>
                </Stack>
              </Group>

              <Text c="dimmed" size="sm">
                Expected goals derived from recent scoring/conceding.
              </Text>
            </Stack>
          </Card>
        </SimpleGrid>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Card withBorder radius="md" p="md" className="glass">
            <Stack gap="sm">
              <Group justify="space-between">
                <Group gap={10}>
                  <IconTrophy size={18} />
                  <Text fw={700}>Key insights</Text>
                </Group>
                <Badge variant="light" color="blue">Rules</Badge>
              </Group>
              {result?.insights?.length ? (
                <List spacing={6} size="sm">
                  {result.insights.map((s) => (
                    <List.Item key={s}>{s}</List.Item>
                  ))}
                </List>
              ) : (
                <Text c="dimmed" size="sm">Not enough data for insights.</Text>
              )}
            </Stack>
          </Card>

          <Card withBorder radius="md" p="md" className="glass">
            <Stack gap="sm">
              <Group justify="space-between">
                <Group gap={10}>
                  <IconShieldCheck size={18} />
                  <Text fw={700}>Confidence</Text>
                </Group>
                <Badge variant="light" color="gray">{safeNumber(result?.dataQuality?.score)}%</Badge>
              </Group>
              <Progress value={safeNumber(result?.dataQuality?.score)} color="green" radius="xl" />
              {result?.dataQuality?.notes?.length ? (
                <Text c="dimmed" size="sm">
                  {result.dataQuality.notes.join(' ')}
                </Text>
              ) : (
                <Text c="dimmed" size="sm">Strong data coverage for this match.</Text>
              )}
            </Stack>
          </Card>
        </SimpleGrid>

        <Accordion variant="separated" radius="md" className="glass" value={accordionValue} onChange={setAccordionValue}>
          <Accordion.Item value="form">
            <Accordion.Control icon={<IconBallFootball size={16} />}>Form & last 5</Accordion.Control>
            <Accordion.Panel>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <Stack gap="xs">
                  <Text fw={700} size="sm">{homeTeam} (home)</Text>
                  <Group gap={6}>
                    {(result?.breakdown?.home?.recentMatches || []).map((m) => (
                      <OutcomeBadge key={m.id} outcome={m.outcome} />
                    ))}
                  </Group>
                  <Stack gap={6} mt={6}>
                    {(result?.breakdown?.home?.recentMatches || []).map((m) => (
                      <Group key={m.id} justify="space-between" wrap="nowrap">
                        <Group gap={10} wrap="nowrap">
                          <Avatar src={m?.opponent?.crest || null} radius="xl" size={22}>
                            {(m?.opponent?.name || '?').slice(0, 1)}
                          </Avatar>
                          <Text size="sm" lineClamp={1}>{m?.opponent?.name || 'Opponent'}</Text>
                          <Badge size="xs" variant="light" color="gray">{m.side}</Badge>
                        </Group>
                        <Text size="sm" fw={700}>
                          {m?.score?.for ?? '—'}–{m?.score?.against ?? '—'}
                        </Text>
                      </Group>
                    ))}
                  </Stack>
                </Stack>

                <Stack gap="xs">
                  <Text fw={700} size="sm">{awayTeam} (away)</Text>
                  <Group gap={6}>
                    {(result?.breakdown?.away?.recentMatches || []).map((m) => (
                      <OutcomeBadge key={m.id} outcome={m.outcome} />
                    ))}
                  </Group>
                  <Stack gap={6} mt={6}>
                    {(result?.breakdown?.away?.recentMatches || []).map((m) => (
                      <Group key={m.id} justify="space-between" wrap="nowrap">
                        <Group gap={10} wrap="nowrap">
                          <Avatar src={m?.opponent?.crest || null} radius="xl" size={22}>
                            {(m?.opponent?.name || '?').slice(0, 1)}
                          </Avatar>
                          <Text size="sm" lineClamp={1}>{m?.opponent?.name || 'Opponent'}</Text>
                          <Badge size="xs" variant="light" color="gray">{m.side}</Badge>
                        </Group>
                        <Text size="sm" fw={700}>
                          {m?.score?.for ?? '—'}–{m?.score?.against ?? '—'}
                        </Text>
                      </Group>
                    ))}
                  </Stack>
                </Stack>
              </SimpleGrid>
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="h2h">
            <Accordion.Control icon={<IconSoccerField size={16} />}>Head-to-head (last 5)</Accordion.Control>
            <Accordion.Panel>
              {(result?.breakdown?.headToHead?.recent || []).length ? (
                <Stack gap={8}>
                  {(result.breakdown.headToHead.recent || []).map((m) => (
                    <Group key={m.id} justify="space-between" wrap="nowrap">
                      <Group gap={10} wrap="nowrap">
                        <Avatar src={m?.homeTeam?.crest || null} radius="xl" size={22}>
                          {(m?.homeTeam?.name || '?').slice(0, 1)}
                        </Avatar>
                        <Text size="sm" lineClamp={1}>{m?.homeTeam?.name || 'Home'}</Text>
                        <Text c="dimmed" size="sm">vs</Text>
                        <Avatar src={m?.awayTeam?.crest || null} radius="xl" size={22}>
                          {(m?.awayTeam?.name || '?').slice(0, 1)}
                        </Avatar>
                        <Text size="sm" lineClamp={1}>{m?.awayTeam?.name || 'Away'}</Text>
                      </Group>
                      <Text size="sm" fw={700}>
                        {m?.score?.home ?? '—'}–{m?.score?.away ?? '—'}
                      </Text>
                    </Group>
                  ))}
                </Stack>
              ) : (
                <Text c="dimmed" size="sm">No recent head-to-head matches found.</Text>
              )}
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="table">
            <Accordion.Control icon={<IconTrophy size={16} />}>Table context</Accordion.Control>
            <Accordion.Panel>
              {result?.breakdown?.home?.table && result?.breakdown?.away?.table ? (
                <Stack gap="sm">
                  <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                    <Card withBorder radius="md" p="md">
                      <Stack gap={6}>
                        <Text fw={700} size="sm">{homeTeam}</Text>
                        <Text c="dimmed" size="sm">
                          Pos {result.breakdown.home.table.position} • Pts {result.breakdown.home.table.points} • GD {result.breakdown.home.table.goalDifference}
                        </Text>
                      </Stack>
                    </Card>
                    <Card withBorder radius="md" p="md">
                      <Stack gap={6}>
                        <Text fw={700} size="sm">{awayTeam}</Text>
                        <Text c="dimmed" size="sm">
                          Pos {result.breakdown.away.table.position} • Pts {result.breakdown.away.table.points} • GD {result.breakdown.away.table.goalDifference}
                        </Text>
                      </Stack>
                    </Card>
                  </SimpleGrid>
                  {(result?.tableContext?.notes || []).length ? (
                    <Text c="dimmed" size="sm">{result.tableContext.notes.join(' ')}</Text>
                  ) : null}
                </Stack>
              ) : (
                <Text c="dimmed" size="sm">Standings not available for this competition.</Text>
              )}
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="details">
            <Accordion.Control icon={<IconListDetails size={16} />}>Debug details</Accordion.Control>
            <Accordion.Panel>
              <ScrollArea h={320} type="auto">
                <pre className="debug-pre">{JSON.stringify(result?.breakdown || {}, null, 2)}</pre>
              </ScrollArea>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </Stack>
    </Card>
  );
}

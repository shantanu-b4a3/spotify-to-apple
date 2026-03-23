import { useEffect, useState } from 'react';
import { Anchor, Badge, Center, Container, Group, Loader, Stack, Text, Title } from '@mantine/core';
import { IconBallFootball } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import MatchForm from './components/MatchForm.jsx';
import ResultCard from './components/ResultCard.jsx';
import { analyzeMatch } from './services/api.js';

export default function App() {
  const [result, setResult] = useState(null);
  const [loadingPermalink, setLoadingPermalink] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const matchId = params.get('matchId');
    if (!matchId) return;

    let cancelled = false;
    (async () => {
      try {
        setLoadingPermalink(true);
        const res = await analyzeMatch(matchId);
        if (!cancelled) setResult(res);
      } catch (e) {
        notifications.show({
          color: 'red',
          title: 'Unable to load match',
          message: e?.response?.data?.error || e?.message || 'Request failed',
        });
      } finally {
        if (!cancelled) setLoadingPermalink(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (result?.match?.id) url.searchParams.set('matchId', String(result.match.id));
    else url.searchParams.delete('matchId');
    window.history.replaceState({}, '', url.toString());
  }, [result]);

  return (
    <Container size="md" py={48}>
      <Stack gap={22}>
        <header>
          <Group justify="space-between" align="center" wrap="wrap">
            <Group gap={10}>
              <IconBallFootball size={22} />
              <Title order={2} style={{ letterSpacing: -0.6 }}>MatchIQ</Title>
              <Badge variant="light" color="green">Insight engine</Badge>
            </Group>
            <Text c="dimmed" size="sm">Understand any football match in under 10 seconds</Text>
          </Group>
        </header>

        {loadingPermalink && (
          <Center py={36}>
            <Group gap={10}>
              <Loader size="sm" />
              <Text c="dimmed" size="sm">Loading match…</Text>
            </Group>
          </Center>
        )}

        {!result && !loadingPermalink && <MatchForm onResult={setResult} />}
        {result && <ResultCard result={result} onReset={() => setResult(null)} />}

        <footer>
          <Text c="dimmed" size="xs" ta="center">
            Powered by{' '}
            <Anchor href="https://www.football-data.org/" target="_blank" rel="noreferrer">
              Football-Data.org
            </Anchor>
          </Text>
        </footer>
      </Stack>
    </Container>
  );
}

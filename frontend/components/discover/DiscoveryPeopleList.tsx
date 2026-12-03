import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { PersonCard } from '@/components/discover/PersonCard';
import { useSendConnectionRequest } from '@/hooks/useDiscover';
import type { DiscoverPerson } from '@/types/discover';

type Props = {
  people: DiscoverPerson[];
  sentUserIds: string[];
  receivedUserIds: string[];
  acceptedUserIds: string[];
};

export function DiscoveryPeopleList({
  people,
  sentUserIds,
  receivedUserIds,
  acceptedUserIds,
}: Props) {
  const connectionRequest = useSendConnectionRequest();
  const [pendingConnections, setPendingConnections] = useState<
    Record<string, boolean>
  >({});
  const [connectionErrors, setConnectionErrors] = useState<
    Record<string, string>
  >({});
  const inFlightConnections = useRef(new Set<string>());

  function getConnectionStatus(personId: string) {
    if (pendingConnections[personId]) return 'loading' as const;
    if (acceptedUserIds.includes(personId)) return 'accepted' as const;
    if (sentUserIds.includes(personId)) return 'sent' as const;
    if (receivedUserIds.includes(personId)) return 'received' as const;
    return 'none' as const;
  }

  async function connectToPerson(personId: string) {
    if (
      inFlightConnections.current.has(personId) ||
      sentUserIds.includes(personId) ||
      receivedUserIds.includes(personId) ||
      acceptedUserIds.includes(personId)
    ) {
      return;
    }

    inFlightConnections.current.add(personId);
    setPendingConnections((current) => ({ ...current, [personId]: true }));
    setConnectionErrors((current) => ({ ...current, [personId]: '' }));
    try {
      await connectionRequest.mutateAsync(personId);
    } catch (error) {
      setConnectionErrors((current) => ({
        ...current,
        [personId]:
          error instanceof Error
            ? error.message
            : 'Could not send the connection request. Please try again.',
      }));
    } finally {
      inFlightConnections.current.delete(personId);
      setPendingConnections((current) => ({ ...current, [personId]: false }));
    }
  }

  return (
    <>
      {people.map((person) => (
        <PersonCard
          key={person.id}
          person={person}
          connectionStatus={getConnectionStatus(person.id)}
          connectionError={connectionErrors[person.id]}
          onConnect={() => void connectToPerson(person.id)}
          onPress={() =>
            router.push({
              pathname: '/users/[userId]',
              params: { userId: person.id },
            })
          }
        />
      ))}
    </>
  );
}

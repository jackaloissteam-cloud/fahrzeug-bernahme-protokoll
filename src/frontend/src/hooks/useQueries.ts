import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Protocol } from "../backend.d";
import { useActor } from "./useActor";

export function useListProtocols() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["protocols"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listProtocols();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetProtocol(id: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["protocol", id?.toString()],
    queryFn: async () => {
      if (!actor || id === null) return null;
      return actor.getProtocol(id);
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

export function useCreateProtocol() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (protocol: Protocol) => {
      if (!actor) throw new Error("Not connected");
      return actor.createProtocol(protocol);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["protocols"] });
    },
  });
}

export function useUpdateProtocol() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      protocol,
    }: { id: bigint; protocol: Protocol }) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateProtocol(id, protocol);
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["protocols"] });
      qc.invalidateQueries({ queryKey: ["protocol", variables.id.toString()] });
    },
  });
}

export function useDeleteProtocol() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteProtocol(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["protocols"] });
    },
  });
}

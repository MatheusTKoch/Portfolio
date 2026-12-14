import { useEffect, useState } from "react";
import { Box, Container, Flex, Text } from "@chakra-ui/react";
import {
  TimelineConnector,
  TimelineContent,
  TimelineDescription,
  TimelineItem,
  TimelineRoot,
  TimelineTitle
} from "./components/ui/timeline";

const COMMITS_URL =
  "https://api.github.com/search/commits?q=author%3AMatheusTKoch&sort=author-date&order=desc&per_page=10";

function formatCommitDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short"
  }).format(date);
}

function firstLine(message) {
  const line = String(message || "").split("\n")[0].trim();
  return line || "Commit sem mensagem";
}

function Activity() {
  const [commits, setCommits] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();

    fetch(COMMITS_URL, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal
    })
      .then((response) => {
        if (!response.ok) throw new Error("commits request failed");
        return response.json();
      })
      .then((data) => {
        const items = Array.isArray(data.items) ? data.items : [];
        const next = items.slice(0, 10).map((item) => ({
          id: item.sha,
          date: formatCommitDate(item.commit?.author?.date || item.commit?.committer?.date),
          message: firstLine(item.commit?.message)
        }));
        setCommits(next);
        setStatus(next.length ? "ready" : "empty");
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setStatus("error");
      });

    return () => controller.abort();
  }, []);

  return (
    <Box as="section" py={{ base: 8, md: 16 }}>
      <Container maxW="container.lg">
        <Text
          fontSize={{ base: "2xl", md: "3xl" }}
          fontWeight="bold"
          textAlign="center"
          mb={{ base: 6, md: 10 }}
          color="whitesmoke"
        >
          O que estou fazendo
        </Text>

        {status === "loading" && (
          <Text color="gray.400" textAlign="center">
            Carregando commits…
          </Text>
        )}

        {status === "error" && (
          <Text color="gray.400" textAlign="center">
            Não foi possível carregar os commits agora.
          </Text>
        )}

        {status === "empty" && (
          <Text color="gray.400" textAlign="center">
            Nenhum commit recente encontrado.
          </Text>
        )}

        {status === "ready" && (
          <Box maxW="760px" mx="auto" textAlign="left">
            <TimelineRoot>
              {commits.map((commit) => (
                <TimelineItem key={commit.id}>
                  <TimelineConnector bg="#23b144" />
                  <TimelineContent>
                    <Flex
                      direction={{ base: "column", sm: "row" }}
                      align={{ base: "flex-start", sm: "baseline" }}
                      gap={{ base: 1, sm: 4 }}
                      textAlign="left"
                    >
                      <TimelineDescription
                        color="gray.400"
                        minW={{ sm: "5.5rem" }}
                        flexShrink={0}
                        textAlign="left"
                      >
                        {commit.date}
                      </TimelineDescription>
                      <TimelineTitle
                        color="whitesmoke"
                        textAlign="left"
                        fontWeight="medium"
                        flex="1"
                        minW="0"
                        whiteSpace="normal"
                      >
                        {commit.message}
                      </TimelineTitle>
                    </Flex>
                  </TimelineContent>
                </TimelineItem>
              ))}
            </TimelineRoot>
          </Box>
        )}
      </Container>
    </Box>
  );
}

export default Activity;

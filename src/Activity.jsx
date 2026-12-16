import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Box, Container, Flex, Text } from "@chakra-ui/react";
import {
  TimelineConnector,
  TimelineContent,
  TimelineItem,
  TimelineRoot
} from "./components/ui/timeline";
import { HoverCard } from "./components/ui/hover-card";
import SectionHeading from "./components/SectionHeading";

// fork:false nesta busca de commits devolve total_count 0, então os forks
// saem no filtro. Pedimos 30 e ficamos com 10 para um fork na página não encurtar a lista.
const COMMITS_URL =
  "https://api.github.com/search/commits?q=author%3AMatheusTKoch&sort=author-date&order=desc&per_page=30";
const COMMIT_CACHE_KEY = "portfolio:github-commits:author:MatheusTKoch:no-forks";
const COMMIT_CACHE_TTL_MS = 5 * 60 * 1000;

function readCachedCommits() {
  try {
    const raw = sessionStorage.getItem(COMMIT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.savedAt !== "number" || !Array.isArray(parsed.commits)) return null;
    if (Date.now() - parsed.savedAt > COMMIT_CACHE_TTL_MS) return null;
    return parsed.commits;
  } catch (error) {
    console.warn("Commit cache unavailable", error);
    return null;
  }
}

function writeCachedCommits(commits) {
  try {
    sessionStorage.setItem(COMMIT_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), commits }));
  } catch (error) {
    console.warn("Commit cache unavailable", error);
  }
}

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

function useCoarsePointer() {
  const [coarse, setCoarse] = useState(() => window.matchMedia("(pointer: coarse)").matches);

  useEffect(() => {
    const query = window.matchMedia("(pointer: coarse)");
    const onChange = () => setCoarse(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return coarse;
}

function CommitMessage({ message }) {
  const textRef = useRef(null);
  const [truncated, setTruncated] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const coarse = useCoarsePointer();

  useEffect(() => {
    const element = textRef.current;
    if (!element) return undefined;

    const measure = () => {
      if (element.dataset.expanded === "true") return;
      setTruncated(element.scrollWidth > element.clientWidth + 1);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [message, expanded, coarse, truncated]);

  const text = (
    <Text
      ref={textRef}
      data-expanded={expanded ? "true" : "false"}
      whiteSpace={expanded ? "normal" : "nowrap"}
      overflow="hidden"
      textOverflow="ellipsis"
      minW="0"
      flex="1"
      textAlign="left"
      color="whitesmoke"
      fontWeight="medium"
      cursor={coarse && truncated ? "pointer" : "default"}
      onClick={() => {
        if (coarse && truncated) setExpanded((value) => !value);
      }}
    >
      {message}
    </Text>
  );

  if (!truncated || coarse) return text;

  return (
    <HoverCard
      positioning={{ placement: "top" }}
      contentProps={{
        bg: "rgba(12, 14, 18, 0.96)",
        color: "whitesmoke",
        borderWidth: "1px",
        borderColor: "whiteAlpha.300",
        boxShadow: "lg",
        px: 3,
        py: 2,
        maxW: "320px"
      }}
      content={
        <Text fontSize="sm" color="whitesmoke" textAlign="left">
          {message}
        </Text>
      }
    >
      {text}
    </HoverCard>
  );
}

CommitMessage.propTypes = {
  message: PropTypes.string.isRequired
};

function Activity() {
  const [commits, setCommits] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const cached = readCachedCommits();
    if (cached) {
      setCommits(cached);
      setStatus(cached.length ? "ready" : "empty");
      return undefined;
    }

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
        const next = items
          .filter((item) => item.repository?.private !== true && item.repository?.fork !== true)
          .slice(0, 10)
          .map((item) => ({
            id: item.sha,
            date: formatCommitDate(item.commit?.author?.date || item.commit?.committer?.date),
            message: firstLine(item.commit?.message),
            repo: item.repository?.name || ""
          }));
        writeCachedCommits(next);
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
        <SectionHeading>O que estou fazendo</SectionHeading>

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
          <Box className="activity-timeline" maxW="760px" mx="auto" mt={{ base: 6, md: 8 }} textAlign="left">
            <TimelineRoot size="md">
              {commits.map((commit, index) => (
                <TimelineItem key={commit.id}>
                  <TimelineConnector className={index === 0 ? "commit-dot commit-dot-live" : "commit-dot"} />
                  <TimelineContent>
                    <Flex align="center" gap={{ base: 3, md: 4 }} minW="0">
                      <Text
                        flexShrink={0}
                        minW="5.2rem"
                        color="gray.400"
                        fontSize="sm"
                        fontVariantNumeric="tabular-nums"
                        textAlign="left"
                      >
                        {commit.date}
                      </Text>
                      <CommitMessage message={commit.message} />
                      {commit.repo ? (
                        <Text
                          flexShrink={0}
                          maxW={{ base: "7.5rem", md: "11rem" }}
                          overflow="hidden"
                          textOverflow="ellipsis"
                          whiteSpace="nowrap"
                          color="gray.400"
                          fontSize="sm"
                          textAlign="left"
                        >
                          {commit.repo}
                        </Text>
                      ) : null}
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

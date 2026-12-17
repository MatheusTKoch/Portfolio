import PropTypes from "prop-types";
import {
  Text,
  Image,
  VStack,
  HStack,
  Box,
  Container,
  Heading,
  Badge,
  Link,
  Flex,
  Wrap,
  WrapItem
} from "@chakra-ui/react";
import { FaGithub } from "react-icons/fa";
import SurfaceCard from "./components/SurfaceCard";
import SectionHeading from "./components/SectionHeading";

const projectsData = [
  {
    id: 1,
    title: "DiviSmart",
    description:
      "Plataforma web para gestão e análise de ativos financeiros: ações, FIIs, tesouro e dividendos, com scraping de cotações, relatórios de valorização e ambiente em Docker.",
    image: "divismart.png",
    technologies: ["Vue 3", "Express", "PostgreSQL", "Redis", "Docker", "Cheerio"],
    demoUrl: "https://matheustkoch.github.io/DiviSmart/",
    repoUrl: "https://github.com/MatheusTKoch/DiviSmart",
    featured: true
  },
  {
    id: 2,
    title: "Visual Weather App",
    description:
      "Previsão do tempo com cena visual, busca por cidade e consulta à Open-Meteo direto do navegador.",
    image: "weather_app.webp",
    technologies: ["Vue 3", "TypeScript", "Three.js", "Open-Meteo"],
    demoUrl: "https://matheustkoch.github.io/visual_weather_app/",
    repoUrl: "https://github.com/MatheusTKoch/visual_weather_app"
  },
  {
    id: 3,
    title: "Task Project",
    description: "Aplicativo para controle da execução de tarefas diárias.",
    image: "task_project.png",
    technologies: ["Vue", "Firebase", "ExpressJS"],
    demoUrl: "https://matheustkoch.github.io/task-project/",
    repoUrl: "https://github.com/MatheusTKoch/task-project"
  },
  {
    id: 4,
    title: "Backup Obsidian",
    description:
      "Script em Python para realizar backup automático de arquivos do Obsidian, com opções de agendamento e personalização.",
    image: "obsidian_backup_tool.png",
    technologies: ["Python"],
    demoUrl: "https://matheustkoch.github.io/Obsidian_Vault_Backup/",
    repoUrl: "https://github.com/MatheusTKoch/Obsidian_Vault_Backup",
    primaryActionLabel: "Ver site"
  }
];

const featuredRepos = [
  {
    name: "ChatbotSocket",
    description: "Chatbot via sockets TCP em Node.js",
    url: "https://github.com/MatheusTKoch/ChatbotSocket"
  },
  {
    name: "moodle_app",
    description: "Aplicação PHP integrada ao Moodle",
    url: "https://github.com/MatheusTKoch/moodle_app"
  },
  {
    name: "apiMailNode",
    description: "API de e-mail com Node.js",
    url: "https://github.com/MatheusTKoch/apiMailNode"
  },
  {
    name: "PrjCursoDelphi",
    description: "Projeto de estudo e prática em Delphi",
    url: "https://github.com/MatheusTKoch/PrjCursoDelphi"
  },
  {
    name: "DevTools",
    description: "Caixa de ferramentas para o desenvolvedor em Delphi 12 VCL",
    url: "https://github.com/MatheusTKoch/Dev_Tools"
  }
];

const pillLink = {
  display: "inline-flex",
  alignItems: "center",
  gap: 2,
  px: 4,
  py: 2,
  borderRadius: "full",
  fontSize: "sm",
  fontWeight: "medium",
  _hover: { textDecoration: "none", transform: "translateY(-1px)" }
};

function ProjectActions({ project }) {
  const hasDownload = Boolean(project.downloadUrl);
  const hasDemo = Boolean(project.demoUrl);
  const primaryHref = hasDownload ? project.downloadUrl : project.demoUrl;
  const primaryLabel = hasDownload ? "Download" : project.primaryActionLabel || "Ver Demo";

  return (
    <HStack mt={4} gap={3} justifyContent="flex-start">
      {hasDownload || hasDemo ? (
        <Link
          href={primaryHref}
          target="_blank"
          rel="noopener noreferrer"
          bg="whiteAlpha.900"
          color="gray.900"
          {...pillLink}
        >
          {primaryLabel}
        </Link>
      ) : null}
      <Link
        href={project.repoUrl}
        target="_blank"
        rel="noopener noreferrer"
        borderWidth="1px"
        borderColor="whiteAlpha.400"
        color="whitesmoke"
        {...pillLink}
        _hover={{
          textDecoration: "none",
          borderColor: "whiteAlpha.800",
          bg: "whiteAlpha.100",
          transform: "translateY(-1px)"
        }}
      >
        <FaGithub />
        Código
      </Link>
    </HStack>
  );
}

ProjectActions.propTypes = {
  project: PropTypes.shape({
    demoUrl: PropTypes.string,
    repoUrl: PropTypes.string.isRequired,
    downloadUrl: PropTypes.string,
    primaryActionLabel: PropTypes.string
  }).isRequired
};

const ProjectCard = ({ project, featured = false }) => (
  <SurfaceCard className="project-card">
    <Flex direction={{ base: "column", md: featured ? "row" : "column" }} h="100%" textAlign="left">
      <Box
        className="project-media"
        position="relative"
        flex={{ md: featured ? "1 1 46%" : undefined }}
        minH={featured ? { base: "220px", md: "280px" } : "200px"}
        maxH={featured ? undefined : "200px"}
      >
        <Image
          src={project.image}
          alt={project.title}
          objectFit="cover"
          objectPosition={featured ? "center top" : "center"}
          w="100%"
          h="100%"
          minH={featured ? { base: "220px", md: "280px" } : "200px"}
          loading="lazy"
        />
        {featured ? (
          <Badge
            position="absolute"
            top={3}
            left={3}
            bg="rgba(255, 255, 255, 0.14)"
            color="whitesmoke"
            borderWidth="1px"
            borderColor="rgba(255, 255, 255, 0.35)"
            borderRadius="md"
            px={3}
            py={1}
            fontSize="xs"
            letterSpacing="wide"
            textTransform="uppercase"
          >
            Destaque
          </Badge>
        ) : null}
      </Box>
      <Box p={6} flex="1" display="flex" flexDirection="column">
        <Flex gap={2} flexWrap="wrap">
          {project.technologies.map((tech) => (
            <Box
              as="span"
              key={tech}
              px={2.5}
              py={0.5}
              borderRadius="full"
              borderWidth="1px"
              borderColor="whiteAlpha.300"
              color="gray.200"
              fontSize="xs"
            >
              {tech}
            </Box>
          ))}
        </Flex>
        <Heading mt={3} fontSize={featured ? "2xl" : "xl"} fontWeight="semibold" lineHeight="tight" color="whitesmoke">
          {project.title}
        </Heading>
        <Text mt={2} fontSize="md" color="gray.200">
          {project.description}
        </Text>
        <Box mt="auto">
          <ProjectActions project={project} />
        </Box>
      </Box>
    </Flex>
  </SurfaceCard>
);

ProjectCard.propTypes = {
  project: PropTypes.shape({
    id: PropTypes.number.isRequired,
    title: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    image: PropTypes.string,
    technologies: PropTypes.arrayOf(PropTypes.string).isRequired,
    demoUrl: PropTypes.string,
    repoUrl: PropTypes.string.isRequired,
    downloadUrl: PropTypes.string,
    primaryActionLabel: PropTypes.string,
    featured: PropTypes.bool
  }).isRequired,
  featured: PropTypes.bool
};

function Projects() {
  const featuredProject = projectsData.find((project) => project.featured);
  const otherProjects = projectsData.filter((project) => !project.featured);

  return (
    <Container maxW="container.xl" py={{ base: 8, md: 16 }}>
      <VStack gap={12}>
        <SectionHeading>Projetos</SectionHeading>

        {featuredProject ? (
          <Box width="100%" maxW={{ base: "100%", md: "960px" }} mx="auto">
            <ProjectCard project={featuredProject} featured />
          </Box>
        ) : null}

        <Flex
          gap={8}
          alignItems="stretch"
          flexDirection={{ base: "column", md: "row" }}
          width="100%"
          flexWrap="wrap"
          justifyContent="center"
        >
          {otherProjects.map((project) => (
            <Box
              key={project.id}
              width={{ base: "100%", md: "calc(33.33% - 22px)" }}
              minW={{ md: "260px" }}
              flex={{ md: "1 1 280px" }}
              maxW={{ md: "360px" }}
            >
              <ProjectCard project={project} />
            </Box>
          ))}
        </Flex>

        <Box
          width="100%"
          maxW="900px"
          mx="auto"
          mt={4}
          p={{ base: 5, md: 6 }}
          borderRadius="xl"
          borderWidth="1px"
          borderColor="whiteAlpha.200"
          bg="rgba(14, 16, 20, 0.72)"
          textAlign="left"
          transition="border-color 0.3s ease"
          _hover={{ borderColor: "rgba(255, 255, 255, 0.28)" }}
        >
          <Flex
            direction={{ base: "column", sm: "row" }}
            align={{ base: "flex-start", sm: "center" }}
            justify="space-between"
            gap={3}
            mb={4}
          >
            <Heading fontSize="xl" color="whitesmoke" fontWeight="semibold">
              Repositórios em destaque
            </Heading>
            <Link
              href="https://github.com/MatheusTKoch"
              target="_blank"
              rel="noopener noreferrer"
              display="inline-flex"
              alignItems="center"
              gap={2}
              color="rgba(255, 255, 255, 0.72)"
              fontSize="sm"
              _hover={{ color: "white", textDecoration: "none" }}
            >
              <FaGithub />
              Ver todos no GitHub
            </Link>
          </Flex>
          <Wrap gap={3}>
            {featuredRepos.map((repo) => (
              <WrapItem key={repo.name}>
                <Link
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  _hover={{ textDecoration: "none" }}
                >
                  <Box
                    px={4}
                    py={3}
                    borderRadius="md"
                    bg="whiteAlpha.100"
                    borderWidth="1px"
                    borderColor="transparent"
                    transition="all 0.25s ease"
                    _hover={{
                      bg: "rgba(255, 255, 255, 0.08)",
                      borderColor: "rgba(255, 255, 255, 0.35)",
                      transform: "translateY(-2px)"
                    }}
                  >
                    <Text color="whitesmoke" fontWeight="medium" fontSize="sm">
                      {repo.name}
                    </Text>
                    <Text color="gray.400" fontSize="xs" mt={0.5}>
                      {repo.description}
                    </Text>
                  </Box>
                </Link>
              </WrapItem>
            ))}
          </Wrap>
        </Box>
      </VStack>
    </Container>
  );
}

export default Projects;

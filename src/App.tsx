import { ThemeToggle } from "./components/study/ThemePreference";
import { LearningOverview } from "./components/study/LearningOverview";
import { Collocations } from "./components/collocations/Collocations";
import { Heading as UIHeading } from "./components/astryx/typography";
import { AppShell } from "@astryxdesign/core/AppShell";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
  SideNavCollapseButton,
} from "@astryxdesign/core/SideNav";
import { MobileNav, MobileNavToggle } from "@astryxdesign/core/MobileNav";
import { TopNav } from "@astryxdesign/core/TopNav";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading as AstryxHeading } from "./components/astryx/typography";
import { Text } from "./components/astryx/typography";
import { Card } from "@astryxdesign/core/Card";
import { LinkProvider } from "@astryxdesign/core/Link";
import { AppLink } from "./components/astryx/utils";
import { FileInput } from "@astryxdesign/core/FileInput";
import { WordFamilies } from "./components/word-families/WordFamilies";
import { PresentTensesLesson } from "./components/lessons/PresentTensesLesson";
import { WritingAssessment } from "./components/writing/WritingAssessment";
import { WritingReview } from "./components/writing/WritingReview";
import { Skeleton } from "./components/ui/skeleton";
import { Alert, AlertDescription } from "./components/astryx/feedback";
import { PracticePanel } from "./components/practice/PracticePanel";
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  HashRouter,
  Route,
  Routes,
  Link,
  Navigate,
  useLocation,
} from "react-router-dom";
import {
  Headphones,
  BookOpen,
  PencilLine,
  Languages,
  LayoutDashboard,
  GraduationCap,
  Check,
  ArrowUpRight,
  History as HistoryIcon,
  Settings as SettingsIcon,
} from "lucide-react";
import { GrammarExercise } from "./components/ai/GrammarExercise";
import { SkillPractice, skillNames } from "./components/practice/SkillPractice";
import { Button } from "./components/ui/button";
import { db, exportBackup, importBackup } from "./lib/db";
import type { PracticeRecord } from "./lib/practice/schema";
const skills = [
  {
    path: "/listening",
    title: "Nghe",
    subtitle: "Listening",
    icon: Headphones,
    description:
      "Audio mới, câu hỏi rõ ràng. Nghe và trả lời theo cách của bạn.",
    meta: "10 câu · Audio AI",
  },
  {
    path: "/reading",
    title: "Đọc",
    subtitle: "General Reading",
    icon: BookOpen,
    description:
      "Đọc tình huống đời sống và công việc. Đối chiếu dẫn chứng sau khi nộp.",
    meta: "10 câu · Đoạn đọc mới",
  },
  {
    path: "/writing",
    title: "Viết",
    subtitle: "General Writing",
    icon: PencilLine,
    description:
      "Thư Task 1 hoặc bài luận Task 2. Nhận góp ý ngay trên bài viết.",
    meta: "Task 1 / 2 · Phản hồi AI",
  },
  {
    path: "/grammar",
    title: "Ngữ pháp",
    subtitle: "Grammar",
    icon: Languages,
    description:
      "Tự điền từ, sửa câu và diễn đạt lại. Luyện đúng điểm bạn muốn cải thiện.",
    meta: "10–50 câu · Chấm AI",
  },
];
const AppRouter =
  import.meta.env.VITE_ROUTER_MODE === "hash" ? HashRouter : BrowserRouter;
function App() {
  return (
    <AppRouter>
      <LinkProvider component={AppLink}>
        <PracticeShell />
      </LinkProvider>
    </AppRouter>
  );
}
const routeNames: Record<string, string> = {
  "/": "Tổng quan",
  "/listening": "Luyện nghe",
  "/reading": "Luyện đọc",
  "/writing": "Luyện viết",
  "/writing-assessment": "Writing Assessment",
  "/writing-review": "Writing Review",
  "/word-families": "Word Families",
  "/collocations": "Collocations",
  "/grammar": "Ngữ pháp",
  "/grammar/lessons/present-tenses": "G01 · Thói quen và thay đổi hiện tại",
  "/history": "Lịch sử bài làm",
  "/settings": "Cài đặt",
};
function PracticeShell() {
  const { pathname } = useLocation();
  const [mobile, setMobile] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => setMobile(false), [pathname]);
  const current = routeNames[pathname] ?? "Luyện tập";
  const groups = [
    {
      title: "Bắt đầu",
      items: [
        {
          path: "/",
          label: "Tổng quan",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: "Luyện tập",
      items: [
        ...skills.map((s) => ({
          path: s.path,
          label: s.title,
          icon: s.icon,
        })),
      ],
    },
    {
      title: "Từ vựng của bạn",
      items: [
        { path: "/collocations", label: "Collocations", icon: BookOpen },
        { path: "/word-families", label: "Word Families", icon: Languages },
      ],
    },
    {
      title: "Bài làm của bạn",
      items: [
        {
          path: "/writing-review",
          label: "Writing Review",
          icon: PencilLine,
        },
        {
          path: "/history",
          label: "Lịch sử bài làm",
          icon: HistoryIcon,
        },
        {
          path: "/settings",
          label: "Sao lưu & cài đặt",
          icon: SettingsIcon,
        },
      ],
    },
  ];
  const navigation = groups.map((group) => (
    <SideNavSection key={group.title} title={group.title}>
      {group.items.map((item) => (
        <SideNavItem
          key={item.path}
          href={item.path}
          label={item.label}
          icon={<item.icon aria-hidden="true" />}
          isSelected={pathname === item.path}
          onClick={() => setMobile(false)}
        />
      ))}
    </SideNavSection>
  ));
  return (
    <AppShell
      variant="section"
      height="fill"
      data-app-shell="astryx"
      onClickCapture={(event) => {
        // Core focuses main itself; prevent its anchor from replacing HashRouter's route.
        if (
          event.target instanceof Element &&
          event.target.closest('a[data-testid="skip-to-content"]')
        ) {
          event.preventDefault();
        }
      }}
      sideNav={
        <SideNav
          collapsible={{
            hasButton: false,
            isCollapsed: collapsed,
            onCollapsedChange: setCollapsed,
          }}
          footerIcons={
            <SideNavCollapseButton
              label={collapsed ? "Mở sidebar" : "Thu gọn sidebar"}
            />
          }
          header={
            <SideNavHeading
              heading="IELTS Practice"
              headingHref="/"
              icon={<GraduationCap />}
            />
          }
          footer={
            <SideNavItem
              href="/settings"
              label="Mục tiêu Overall 6.5"
              icon={<GraduationCap />}
            />
          }
        >
          {navigation}
        </SideNav>
      }
      mobileNav={{
        hasToggle: false,
        isOpen: mobile,
        onOpenChange: setMobile,
        content: (
          <MobileNav
            isOpen={mobile}
            onOpenChange={setMobile}
            label="Sidebar"
            header={<AstryxHeading level={2}>IELTS Practice</AstryxHeading>}
          >
            {navigation}
          </MobileNav>
        ),
      }}
      topNav={
        <TopNav
          label="Điều hướng trang"
          heading={
            <HStack gap={2}>
              <MobileNavToggle label="Toggle navigation" />
              <Text weight="medium">{current}</Text>
            </HStack>
          }
          endContent={
            <HStack gap={3}>
              <HStack gap={1} className="workspace-save">
                <Check size={14} aria-hidden="true" />
                <Text type="supporting" color="secondary">
                  Tự động lưu
                </Text>
              </HStack>
              <ThemeToggle />
            </HStack>
          }
        />
      }
    >
      <Layout height="auto" contentWidth={1200} padding={4}>
        <LayoutContent>
          <VStack
            id="practice-content"
            gap={6}
            tabIndex={-1}
            className="workspace-content"
          >
            <Routes>
              <Route path="/" element={<Home />} />
              <Route
                path="/listening"
                element={<SkillPractice key="listening" skill="listening" />}
              />
              <Route
                path="/reading"
                element={<SkillPractice key="reading" skill="reading" />}
              />
              <Route
                path="/writing"
                element={<SkillPractice key="writing" skill="writing" />}
              />
              <Route
                path="/writing-assessment"
                element={<WritingAssessment />}
              />
              <Route path="/collocations" element={<Collocations />} />
              <Route path="/word-families" element={<WordFamilies />} />
              <Route path="/writing-review" element={<WritingReview />} />
              <Route path="/grammar" element={<GrammarExercise />} />
              <Route
                path="/grammar/lessons/present-tenses"
                element={<PresentTensesLesson />}
              />
              <Route path="/history" element={<PracticeHistory />} />
              <Route path="/settings" element={<Settings />} />
              {[
                "/path",
                "/learn/:lessonId",
                "/lessons",
                "/lessons/*",
                "/families/*",
                "/practice",
                "/errors",
                "/progress",
              ].map((path) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <Navigate
                      to={
                        path === "/errors" || path === "/progress"
                          ? "/history"
                          : "/grammar"
                      }
                      replace
                    />
                  }
                />
              ))}
              <Route
                path="*"
                element={
                  <>
                    <UIHeading level={1}>Không tìm thấy trang</UIHeading>
                    <Link to="/">Chọn kỹ năng luyện tập</Link>
                  </>
                }
              />
            </Routes>
            <HStack
              as="footer"
              gap={3}
              wrap="wrap"
              justify="between"
              className="workspace-footer"
            >
              <Text type="supporting" color="secondary">
                IELTS General Practice
              </Text>
              <Text type="supporting" color="secondary">
                {pathname === "/word-families" || pathname === "/collocations"
                  ? "Thư viện bạn nhập · Chấm trực tiếp trên thiết bị"
                  : "Nội dung và phản hồi do AI tạo · Điểm luyện tập không phải kết quả thi chính thức."}
              </Text>
            </HStack>
          </VStack>
        </LayoutContent>
      </Layout>
    </AppShell>
  );
}
function Heading({
  tag,
  title,
  children,
}: {
  tag: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <VStack className="heading">
      <VStack className="eyebrow">{tag}</VStack>
      <UIHeading level={1}>{title}</UIHeading>
      {children && <Text as="p">{children}</Text>}
    </VStack>
  );
}
function Home() {
  return (
    <VStack gap={6} className="study-dashboard">
      <Heading
        tag="IELTS GENERAL TRAINING · STUDY DESK"
        title="Hôm nay bạn muốn luyện gì?"
      >
        Mỗi buổi học, một bước tiến. Tiếp tục bài cũ hoặc chọn nội dung bạn muốn
        cải thiện.
      </Heading>
      <LearningOverview />
      <VStack gap={3}>
        <HStack justify="between" gap={3} wrap="wrap">
          <AstryxHeading level={2}>Luyện theo kỹ năng</AstryxHeading>
          <Text type="supporting" color="secondary">
            Bài mới, phản hồi theo từng câu
          </Text>
        </HStack>
        <Grid columns={{ minWidth: 260, max: 2 }} gap={4}>
          {skills.map((s) => (
            <Link
              key={s.path}
              to={s.path}
              className="home-skill-link study-skill-link"
            >
              <Card className="study-skill" padding={5}>
                <VStack gap={4}>
                  <HStack gap={3} justify="between">
                    <HStack gap={3}>
                      <Text className="study-skill-icon">
                        <s.icon aria-hidden="true" />
                      </Text>
                      <VStack gap={0.5}>
                        <AstryxHeading level={3}>{s.title}</AstryxHeading>
                        <Text type="supporting" color="secondary">
                          {s.subtitle}
                        </Text>
                      </VStack>
                    </HStack>
                    <ArrowUpRight aria-hidden="true" size={20} />
                  </HStack>
                  <Text as="p" color="secondary">
                    {s.description}
                  </Text>
                  <HStack justify="between" gap={2}>
                    <Text type="supporting" weight="medium">
                      {s.title === "Viết"
                        ? "Task 1 / 2"
                        : s.title === "Ngữ pháp"
                          ? "10–50 câu"
                          : "10 câu"}
                    </Text>
                    <Text type="supporting" color="secondary">
                      Bắt đầu luyện
                    </Text>
                  </HStack>
                </VStack>
              </Card>
            </Link>
          ))}
        </Grid>
      </VStack>
      <VStack gap={3}>
        <AstryxHeading level={2}>Từ vựng của bạn</AstryxHeading>
        <Grid columns={{ minWidth: 260, max: 2 }} gap={4}>
          <Link to="/collocations" className="study-library-link">
            <HStack gap={3}>
              <BookOpen aria-hidden="true" />
              <VStack gap={1}>
                <Text weight="semibold">Collocations</Text>
                <Text color="secondary" type="supporting">
                  Nhìn nghĩa Việt, nhớ cụm tiếng Anh
                </Text>
              </VStack>
              <ArrowUpRight aria-hidden="true" />
            </HStack>
          </Link>
          <Link to="/word-families" className="study-library-link">
            <HStack gap={3}>
              <Languages aria-hidden="true" />
              <VStack gap={1}>
                <Text weight="semibold">Word Families</Text>
                <Text color="secondary" type="supporting">
                  Luyện dạng từ và cách dùng trong câu
                </Text>
              </VStack>
              <ArrowUpRight aria-hidden="true" />
            </HStack>
          </Link>
        </Grid>
      </VStack>
      <HomeActivity />
      <Text as="p" color="secondary" type="supporting">
        Bài làm và thư viện được lưu trên thiết bị này. Sao lưu định kỳ để giữ
        tiến độ của bạn.
      </Text>
    </VStack>
  );
}
function HomeActivity() {
  const [data, setData] = useState<{
    runs: PracticeRecord[];
  }>();
  const [error, setError] = useState("");
  async function load() {
    setError("");
    try {
      const runs = await db.practiceRuns
        .orderBy("updatedAt")
        .reverse()
        .toArray();
      setData({ runs });
    } catch {
      setError("Không đọc được bài làm đã lưu.");
    }
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <VStack className="home-activity-grid">
      <PracticePanel
        title="Bài luyện gần đây"
        description="Bài nghe, đọc và viết trên thiết bị này"
      >
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>
              {error}
              <Button
                type="button"
                variant="outline"
                onClick={() => void load()}
              >
                Thử lại
              </Button>
            </AlertDescription>
          </Alert>
        ) : !data ? (
          <VStack
            role="status"
            aria-label="Đang đọc bài làm"
            className="loading-question"
          >
            <Skeleton className="h-4 w-full motion-reduce:animate-none" />
            <Skeleton className="h-4 w-2/3 motion-reduce:animate-none" />
          </VStack>
        ) : data.runs.length ? (
          <VStack className="practice-history-list">
            {data.runs.slice(0, 5).map((run) => (
              <Link
                key={run.id}
                to={`/${run.exercise.settings.skill}?id=${run.id}`}
              >
                <Text type="inherit">{run.exercise.title}</Text>
                <small>
                  {skillNames[run.exercise.settings.skill]} ·{" "}
                  {new Date(run.date).toLocaleDateString("vi-VN")} ·{" "}
                  {run.result ? "Đã chấm" : "Tiếp tục làm"}
                </small>
              </Link>
            ))}
          </VStack>
        ) : (
          <VStack className="home-empty">
            <BookOpen size={24} aria-hidden="true" />
            <UIHeading level={2}>Chưa có bài luyện đã lưu</UIHeading>
            <Text as="p">Tạo bài đầu tiên để bắt đầu lưu tiến độ tại đây.</Text>
            <Button asChild variant="outline">
              <Link to="/listening">Tạo bài nghe</Link>
            </Button>
          </VStack>
        )}
        <Button asChild variant="ghost">
          <Link to="/history">
            Xem lịch sử bài làm <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </PracticePanel>
      <PracticePanel
        title="Mục tiêu của bạn"
        description="IELTS General Training"
      >
        <VStack className="workspace-goal">
          <Text type="inherit">Mục tiêu Overall</Text>
          <strong>6.5</strong>
          <Text as="p">Nghe 7.0 · Đọc 7.0 · Viết 6.0+</Text>
        </VStack>
        <Button asChild variant="outline">
          <Link to="/settings">Sao lưu & cài đặt</Link>
        </Button>
      </PracticePanel>
    </VStack>
  );
}
function PracticeHistory() {
  const [runs, setRuns] = useState<PracticeRecord[]>([]),
    [legacy, setLegacy] = useState<
      {
        id: string;
        text: string;
        feedback: string;
      }[]
    >([]),
    [error, setError] = useState("");
  useEffect(() => {
    Promise.all([
      db.practiceRuns.orderBy("updatedAt").reverse().toArray(),
      db.aiAttempts.orderBy("date").reverse().toArray(),
      db.writing.toArray(),
      db.attempts.orderBy("date").reverse().toArray(),
    ])
      .then(([r, a, w, old]) => {
        setRuns(r);
        setLegacy([
          ...a.map((x) => ({
            id: x.id,
            text: x.userAnswer,
            feedback: x.result.feedbackVi,
          })),
          ...w.map((x) => ({
            id: `w-${x.id}`,
            text: x.text,
            feedback: "Bài viết đã lưu trước khi chuyển sang luyện AI.",
          })),
          ...old.map((x) => ({
            id: `a-${x.id}`,
            text: x.answer,
            feedback:
              x.result === "correct"
                ? "Đúng"
                : x.result === "incorrect"
                  ? "Chưa đúng"
                  : "Cần xem lại",
          })),
        ]);
      })
      .catch(() => setError("Không đọc được lịch sử. Hãy tải lại trang."));
  }, []);
  return (
    <>
      <Heading tag="YOUR WORK" title="Lịch sử bài làm">
        Bài đã tạo, bài đang làm và phản hồi của bạn.
      </Heading>
      {error && (
        <Text role="alert" as="p">
          {error}
        </Text>
      )}
      <PracticePanel title="Bài luyện AI">
        {runs.length ? (
          <VStack className="practice-history-list">
            {runs.map((r) => (
              <Link key={r.id} to={`/${r.exercise.settings.skill}?id=${r.id}`}>
                <Text type="inherit">{r.exercise.title}</Text>
                <small>
                  {skillNames[r.exercise.settings.skill]} ·{" "}
                  {new Date(r.date).toLocaleDateString("vi-VN")} ·{" "}
                  {r.result ? "Đã chấm" : "Tiếp tục làm"}
                </small>
              </Link>
            ))}
          </VStack>
        ) : (
          <Text as="p">
            Chưa có bài Nghe, Đọc hoặc Viết mới.{" "}
            <Link to="/">Chọn một kỹ năng để bắt đầu.</Link>
          </Text>
        )}
        <Text as="p">
          <Link to="/grammar">Mở bài ngữ pháp và các bài đã lưu →</Link>
        </Text>
      </PracticePanel>
      <PracticePanel>
        <details className="practice-history">
          <summary>Lịch sử cũ ({legacy.length} bài làm)</summary>
          <Text as="p">
            Dữ liệu trước khi đổi giao diện vẫn được giữ. Bạn có thể xuất toàn
            bộ trong phần sao lưu.
          </Text>
          {legacy.map((x) => (
            <VStack className="answer-feedback" key={x.id}>
              <Text as="p">{x.text}</Text>
              <Text as="p">{x.feedback}</Text>
            </VStack>
          ))}
        </details>
      </PracticePanel>
    </>
  );
}
function Settings() {
  const [message, setMessage] = useState("");
  const refresh = async () => {};
  async function backup() {
    try {
      const blob = new Blob([JSON.stringify(await exportBackup(), null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "grammar-studio-backup.json";
      a.click();
      URL.revokeObjectURL(url);
      setMessage("Backup downloaded.");
    } catch {
      setMessage("Export failed.");
    }
  }
  return (
    <>
      <Heading tag="YOUR SPACE, YOUR DATA" title="Settings.">
        Your learning history is stored locally in this browser.
      </Heading>
      <PracticePanel title="Learning profile">
        <Text as="p">
          IELTS General Training · Current estimate 5.0–5.5 · Overall target 6.5
        </Text>
        <Text as="p">Listening 7.0 · Reading 7.0 · Writing 6.0+</Text>
        <Text as="p">Daily plan: 180 minutes · 24 weeks</Text>
        <UIHeading level={2}>Backup & restore</UIHeading>
        <Text as="p">
          Export regularly to keep your progress when switching devices or
          clearing browser data.
        </Text>
        <Button onClick={() => void backup()}>Export backup</Button>
        <VStack className="field import">
          Restore backup (replaces local progress)
          <FileInput
            label="Restore backup (replaces local progress)"
            isLabelHidden
            value={null}
            accept="application/json"
            onChange={async (selected) => {
              const file = Array.isArray(selected) ? selected[0] : selected;
              if (!file) return;
              try {
                const data = JSON.parse(await file.text());
                if (
                  !window.confirm(
                    "Replace all local learning progress with this backup?",
                  )
                )
                  return;
                await importBackup(data);
                await refresh();
                setMessage("Backup restored.");
              } catch {
                setMessage(
                  "Invalid backup or restore failed. Use a valid backup.",
                );
              }
            }}
          />
        </VStack>
        <Text role="status" as="p">
          {message}
        </Text>
        <Text as="p">
          Bốn kỹ năng: Nghe, Đọc, Viết và Ngữ pháp. Không có bài học lý thuyết
          hay điều kiện mở khoá.
        </Text>
        <Text as="p">
          Âm thanh đã tải được lưu trên thiết bị này; bản sao lưu JSON chứa bài
          làm và kết quả, không kèm file âm thanh.
        </Text>
      </PracticePanel>
    </>
  );
}
export default App;

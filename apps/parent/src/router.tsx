import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, useLocation } from 'react-router';
import { Layout } from './Layout';
import { LoginPage } from './pages/LoginPage';
import { RemotePage } from './pages/RemotePage';

const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })),
);
const AuthFormPage = lazy(() =>
  import('./pages/AuthFormPage').then((m) => ({ default: m.AuthFormPage })),
);
const ChildrenPage = lazy(() =>
  import('./pages/ChildrenPage').then((m) => ({ default: m.ChildrenPage })),
);
const DeckPage = lazy(() => import('./pages/DecksPage').then((m) => ({ default: m.DeckPage })));
const DecksPage = lazy(() => import('./pages/DecksPage').then((m) => ({ default: m.DecksPage })));
const DevicesPage = lazy(() =>
  import('./pages/DevicesPage').then((m) => ({ default: m.DevicesPage })),
);
const GamesPage = lazy(() => import('./pages/GamesPage').then((m) => ({ default: m.GamesPage })));
const ModerationItemPage = lazy(() =>
  import('./pages/ModerationItemPage').then((m) => ({ default: m.ModerationItemPage })),
);
const ModerationPage = lazy(() =>
  import('./pages/ModerationPage').then((m) => ({ default: m.ModerationPage })),
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);
const CapturesPage = lazy(() =>
  import('./pages/CapturesPage').then((m) => ({ default: m.CapturesPage })),
);
const ContentPage = lazy(() =>
  import('./pages/ContentPage').then((m) => ({ default: m.ContentPage })),
);
const MorePage = lazy(() => import('./pages/MorePage').then((m) => ({ default: m.MorePage })));
const CallsPage = lazy(() => import('./pages/CallsPage').then((m) => ({ default: m.CallsPage })));
const ChildPage = lazy(() => import('./pages/ChildPage').then((m) => ({ default: m.ChildPage })));
const RoutinePage = lazy(() =>
  import('./pages/RoutinePage').then((m) => ({ default: m.RoutinePage })),
);
const PlanPage = lazy(() => import('./pages/PlanPage').then((m) => ({ default: m.PlanPage })));
const SegmentEditorPage = lazy(() =>
  import('./pages/SegmentEditorPage').then((m) => ({ default: m.SegmentEditorPage })),
);
const VideosPage = lazy(() =>
  import('./pages/VideosPage').then((m) => ({ default: m.VideosPage })),
);
const VoicePage = lazy(() => import('./pages/VoicePage').then((m) => ({ default: m.VoicePage })));
const BackupPage = lazy(() =>
  import('./pages/BackupPage').then((m) => ({ default: m.BackupPage })),
);
const MomVoicePage = lazy(() =>
  import('./pages/MomVoicePage').then((m) => ({ default: m.MomVoicePage })),
);
const VoicesPage = lazy(() =>
  import('./pages/VoicesPage').then((m) => ({ default: m.VoicesPage })),
);
const FamiliesPage = lazy(() =>
  import('./pages/FamiliesPage').then((m) => ({ default: m.FamiliesPage })),
);
const SleepPage = lazy(() => import('./pages/SleepPage').then((m) => ({ default: m.SleepPage })));
const HabitsPage = lazy(() =>
  import('./pages/HabitsPage').then((m) => ({ default: m.HabitsPage })),
);

const page = (el: ReactNode) => <Suspense fallback={null}>{el}</Suspense>;

/** Старые адреса (/home, /now?listen=… из push) → «Пульт» с теми же параметрами (этап 47). */
function ToRemote() {
  const { search } = useLocation();
  return <Navigate to={`/remote${search}`} replace />;
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/setup', element: page(<AuthFormPage mode="setup" />) },
  { path: '/invite', element: page(<AuthFormPage mode="invite" />) },
  // Проверка синтеза речи на телефоне ребёнка — без входа, данных не показывает.
  { path: '/voices', element: page(<VoicesPage />) },
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/remote" replace /> },
      { path: 'remote', element: <RemotePage /> },
      { path: 'home', element: <ToRemote /> },
      { path: 'content', element: page(<ContentPage />) },
      { path: 'progress', element: page(<AnalyticsPage />) },
      { path: 'more', element: page(<MorePage />) },
      { path: 'voice', element: page(<VoicePage />) },
      { path: 'backup', element: page(<BackupPage />) },
      { path: 'mom-voice', element: page(<MomVoicePage />) },
      // Этап 40: «Подробно сейчас» — теперь «Пульт» (старые push ведут сюда).
      { path: 'now', element: <ToRemote /> },
      { path: 'child/:id', element: page(<ChildPage />) },
      { path: 'routine', element: page(<RoutinePage />) },
      { path: 'habits', element: page(<HabitsPage />) },
      { path: 'sleep', element: page(<SleepPage />) },
      { path: 'plan', element: page(<PlanPage />) },
      { path: 'analytics', element: page(<AnalyticsPage />) },
      { path: 'captures', element: page(<CapturesPage />) },
      { path: 'calls', element: page(<CallsPage />) },
      // Из push о звонке: экран звонка откроется поверх.
      { path: 'call/:id', element: page(<CallsPage />) },
      { path: 'moderation', element: page(<ModerationPage />) },
      { path: 'moderation/:id', element: page(<ModerationItemPage />) },
      { path: 'videos', element: page(<VideosPage />) },
      { path: 'videos/new', element: page(<SegmentEditorPage />) },
      { path: 'videos/:id', element: page(<SegmentEditorPage />) },
      { path: 'decks', element: page(<DecksPage />) },
      { path: 'decks/:id', element: page(<DeckPage />) },
      { path: 'games', element: page(<GamesPage />) },
      { path: 'children', element: page(<ChildrenPage />) },
      { path: 'devices', element: page(<DevicesPage />) },
      { path: 'account', element: page(<AccountPage />) },
      { path: 'families', element: page(<FamiliesPage />) },
      { path: '*', element: <Navigate to="/remote" replace /> },
    ],
  },
]);

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { toast, Toaster } from 'sonner';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './components/ui/dialog';
import keyImage from './assets/key.png';
import closedChest from './assets/treasure_closed.png';
import treasureChest from './assets/treasure_opened.png';
import skeletonChest from './assets/treasure_opened_skeleton.png';
import chestOpenSound from './audios/chest_open.mp3';
import evilLaughSound from './audios/chest_open_with_evil_laugh.mp3';
import { isAuthenticated, getEmail, setAuth, clearAuth } from './lib/auth';
import api from './lib/api';

interface Box {
  id: number;
  isOpen: boolean;
  hasTreasure: boolean;
}

interface ScoreRecord {
  score: number;
  won: number;
  played_at: string;
}

export default function App() {
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [score, setScore] = useState(0);
  const [gameEnded, setGameEnded] = useState(false);
  const [loggedIn, setLoggedIn] = useState(isAuthenticated());
  const [userEmail, setUserEmail] = useState(getEmail() ?? '');
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [scoreHistory, setScoreHistory] = useState<ScoreRecord[]>([]);

  // Signin form state
  const [siEmail, setSiEmail] = useState('');
  const [siPassword, setSiPassword] = useState('');
  const [siError, setSiError] = useState('');
  const [siLoading, setSiLoading] = useState(false);

  // Signup form state
  const [suEmail, setSuEmail] = useState('');
  const [suPassword, setSuPassword] = useState('');
  const [suConfirm, setSuConfirm] = useState('');
  const [suError, setSuError] = useState('');
  const [suLoading, setSuLoading] = useState(false);

  const initializeGame = () => {
    const treasureBoxIndex = Math.floor(Math.random() * 3);
    setBoxes(Array.from({ length: 3 }, (_, i) => ({
      id: i,
      isOpen: false,
      hasTreasure: i === treasureBoxIndex,
    })));
    setScore(0);
    setGameEnded(false);
  };

  useEffect(() => { initializeGame(); }, []);

  useEffect(() => {
    if (loggedIn) fetchScores();
  }, [loggedIn]);

  const fetchScores = async () => {
    try {
      const { data } = await api.get('/scores');
      setScoreHistory(data);
    } catch {
      // ignore
    }
  };

  const openBox = (boxId: number) => {
    if (gameEnded) return;
    const box = boxes.find(b => b.id === boxId);
    if (!box || box.isOpen) return;

    const newScore = box.hasTreasure ? score + 250 : score - 50;
    setScore(newScore);
    new Audio(box.hasTreasure ? chestOpenSound : evilLaughSound).play();

    const updatedBoxes = boxes.map(b => b.id === boxId ? { ...b, isOpen: true } : b);
    setBoxes(updatedBoxes);

    const treasureFound = updatedBoxes.some(b => b.isOpen && b.hasTreasure);
    const allOpened = updatedBoxes.every(b => b.isOpen);
    if (treasureFound || allOpened) {
      setGameEnded(true);
      if (loggedIn) {
        api.post('/scores', { score: newScore, won: treasureFound })
          .then(fetchScores)
          .catch(() => {});
      }
    }
  };

  const handleSignin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSiError('');
    if (!siEmail || !siPassword) {
      setSiError('請填寫 email 與密碼');
      return;
    }
    setSiLoading(true);
    try {
      const res = await api.post('/signin', { email: siEmail, password: siPassword });
      setAuth(res.data.token, res.data.email);
      setLoggedIn(true);
      setUserEmail(res.data.email);
      setAuthOpen(false);
      setSiEmail(''); setSiPassword('');
      toast.success('登入成功！歡迎回來 ' + res.data.email);
    } catch (err: any) {
      const msg = err.response?.data?.error ?? '登入失敗，請稍後再試';
      setSiError(msg);
      toast.error(msg);
    } finally {
      setSiLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuError('');
    if (!suEmail || !suPassword || !suConfirm) {
      setSuError('請填寫所有欄位');
      return;
    }
    if (suPassword.length < 6) {
      setSuError('密碼至少需要 6 個字元');
      return;
    }
    if (suPassword !== suConfirm) {
      setSuError('兩次密碼不一致');
      return;
    }
    setSuLoading(true);
    try {
      const res = await api.post('/signup', { email: suEmail, password: suPassword });
      setAuth(res.data.token, res.data.email);
      setLoggedIn(true);
      setUserEmail(res.data.email);
      setAuthOpen(false);
      setSuEmail(''); setSuPassword(''); setSuConfirm('');
      toast.success('註冊成功！歡迎加入 ' + res.data.email);
    } catch (err: any) {
      const msg = err.response?.data?.error ?? '註冊失敗，請稍後再試';
      setSuError(msg);
      toast.error(msg);
    } finally {
      setSuLoading(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    setLoggedIn(false);
    setUserEmail('');
    setScoreHistory([]);
    toast.success('已登出');
  };

  const handleOpenAuth = () => {
    setSiEmail(''); setSiPassword(''); setSiError('');
    setSuEmail(''); setSuPassword(''); setSuConfirm(''); setSuError('');
    setAuthTab('signin');
    setAuthOpen(true);
  };

  const switchTab = (tab: 'signin' | 'signup') => {
    setSiError(''); setSuError('');
    setAuthTab(tab);
  };

  const formatDate = (s: string) => new Date(s).toLocaleString('zh-TW', {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-amber-100 flex flex-col items-center p-8">
      <Toaster position="top-center" richColors />

      {/* Header */}
      <div className="w-full max-w-2xl flex justify-end mb-4">
        {loggedIn ? (
          <div className="flex items-center gap-3">
            <span className="text-amber-800 text-sm">{userEmail}</span>
            <Button variant="outline" size="sm" onClick={handleLogout}
              className="border-amber-400 text-amber-800 hover:bg-amber-100">
              登出
            </Button>
          </div>
        ) : (
          <Button variant="outline" size="sm" onClick={handleOpenAuth}
            className="border-amber-400 text-amber-800 hover:bg-amber-100">
            登入 / 註冊
          </Button>
        )}
      </div>

      {/* Title */}
      <div className="text-center mb-8">
        <h1 className="text-4xl mb-4 text-amber-900">🏴‍☠️ Treasure Hunt Game 🏴‍☠️</h1>
        <p className="text-amber-800 mb-4">Click on the treasure chests to discover what's inside!</p>
        <p className="text-amber-700 text-sm">💰 Treasure: +$250 | 💀 Skeleton: -$50</p>
        {!loggedIn && (
          <p className="text-amber-600 text-xs mt-2">登入後可記錄遊戲分數</p>
        )}
      </div>

      {/* Score + Result */}
      <div className="mb-8 flex items-center gap-6">
        <div className="text-2xl text-center p-4 bg-amber-200/80 backdrop-blur-sm rounded-lg shadow-lg border-2 border-amber-400">
          <span className="text-amber-900">Current Score: </span>
          <span className={score >= 0 ? 'text-green-600' : 'text-red-600'}>${score}</span>
        </div>
        <div className={`w-24 h-24 rounded-full border-4 border-red-500 flex items-center justify-center text-xl font-bold ${
          score > 0 ? 'text-green-600' : score < 0 ? 'text-red-600' : 'text-amber-700'
        }`}>
          {gameEnded ? (score > 0 ? 'Win' : score < 0 ? 'Loss' : 'Tie') : ''}
        </div>
      </div>

      {/* Chests */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
        {boxes.map((box) => (
          <motion.div
            key={box.id}
            className="flex flex-col items-center"
            style={!box.isOpen ? { cursor: `url(${keyImage}) 4 4, pointer` } : { cursor: 'default' }}
            whileHover={{ scale: box.isOpen ? 1 : 1.05 }}
            whileTap={{ scale: box.isOpen ? 1 : 0.95 }}
            onClick={() => openBox(box.id)}
          >
            <motion.div
              initial={{ rotateY: 0 }}
              animate={{ rotateY: box.isOpen ? 180 : 0, scale: box.isOpen ? 1.1 : 1 }}
              transition={{ duration: 0.6, ease: 'easeInOut' }}
              className="relative"
            >
              <img
                src={box.isOpen ? (box.hasTreasure ? treasureChest : skeletonChest) : closedChest}
                alt={box.isOpen ? (box.hasTreasure ? 'Treasure!' : 'Skeleton!') : 'Treasure Chest'}
                className="w-48 h-48 object-contain drop-shadow-lg"
              />
              {box.isOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="absolute -top-8 left-1/2 transform -translate-x-1/2"
                >
                  {box.hasTreasure
                    ? <div className="text-2xl animate-bounce">✨💰✨</div>
                    : <div className="text-2xl animate-pulse">💀👻💀</div>}
                </motion.div>
              )}
            </motion.div>
            <div className="mt-4 text-center">
              {box.isOpen ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4, duration: 0.3 }}
                  className={`text-lg p-2 rounded-lg ${
                    box.hasTreasure
                      ? 'bg-green-100 text-green-800 border border-green-300'
                      : 'bg-red-100 text-red-800 border border-red-300'
                  }`}
                >
                  {box.hasTreasure ? '+$250' : '-$50'}
                </motion.div>
              ) : (
                <div className="text-amber-700 p-2">Click to open!</div>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Game Over */}
      {gameEnded && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <div className="mb-4 p-6 bg-amber-200/80 backdrop-blur-sm rounded-xl shadow-lg border-2 border-amber-400">
            <h2 className="text-2xl mb-2 text-amber-900">Game Over!</h2>
            <p className="text-lg text-amber-800">
              Final Score: <span className={score >= 0 ? 'text-green-600' : 'text-red-600'}>${score}</span>
            </p>
            <p className="text-sm text-amber-600 mt-2">
              {boxes.some(b => b.isOpen && b.hasTreasure)
                ? 'Treasure found! Well done, treasure hunter! 🎉'
                : 'No treasure found this time! Better luck next time! 💀'}
            </p>
          </div>
          <Button onClick={initializeGame} className="text-lg px-8 py-4 bg-amber-600 hover:bg-amber-700 text-white">
            Play Again
          </Button>
        </motion.div>
      )}

      {/* Score History */}
      {loggedIn && scoreHistory.length > 0 && (
        <div className="mt-10 w-full max-w-md">
          <h3 className="text-xl text-amber-900 mb-3 text-center">最近 5 次分數</h3>
          <div className="bg-amber-200/80 backdrop-blur-sm rounded-xl border-2 border-amber-400 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-amber-300/60 text-amber-900">
                  <th className="py-2 px-4 text-left">時間</th>
                  <th className="py-2 px-4 text-center">分數</th>
                  <th className="py-2 px-4 text-center">結果</th>
                </tr>
              </thead>
              <tbody>
                {scoreHistory.map((r, i) => (
                  <tr key={i} className="border-t border-amber-300/50">
                    <td className="py-2 px-4 text-amber-800">{formatDate(r.played_at)}</td>
                    <td className={`py-2 px-4 text-center font-semibold ${r.score >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                      ${r.score}
                    </td>
                    <td className="py-2 px-4 text-center">
                      {r.won ? '🏆 勝' : '💀 敗'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Auth Dialog */}
      <Dialog open={authOpen} onOpenChange={setAuthOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-amber-900">玩家登入</DialogTitle>
          </DialogHeader>

          {/* Tab switcher */}
          <div className="flex rounded-xl bg-muted p-1 mb-4">
            <button type="button" onClick={() => switchTab('signin')}
              className={`flex-1 rounded-lg py-1.5 text-sm font-medium transition-colors ${
                authTab === 'signin' ? 'bg-white shadow text-amber-900' : 'text-muted-foreground hover:text-foreground'
              }`}>
              登入
            </button>
            <button type="button" onClick={() => switchTab('signup')}
              className={`flex-1 rounded-lg py-1.5 text-sm font-medium transition-colors ${
                authTab === 'signup' ? 'bg-white shadow text-amber-900' : 'text-muted-foreground hover:text-foreground'
              }`}>
              註冊
            </button>
          </div>

          {/* Sign In */}
          {authTab === 'signin' && (
            <form onSubmit={handleSignin} className="space-y-4">
              <div>
                <Label htmlFor="si-email">Email</Label>
                <Input
                  id="si-email"
                  type="email"
                  placeholder="your@email.com"
                  value={siEmail}
                  onChange={e => setSiEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <div>
                <Label htmlFor="si-password">密碼</Label>
                <Input
                  id="si-password"
                  type="password"
                  placeholder="••••••"
                  value={siPassword}
                  onChange={e => setSiPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
              {siError && <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded p-2">{siError}</p>}
              <Button type="submit" disabled={siLoading} className="w-full bg-amber-600 hover:bg-amber-700 text-white">
                {siLoading ? '登入中...' : '登入'}
              </Button>
            </form>
          )}

          {/* Sign Up */}
          {authTab === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <Label htmlFor="su-email">Email</Label>
                <Input
                  id="su-email"
                  type="email"
                  placeholder="your@email.com"
                  value={suEmail}
                  onChange={e => setSuEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <div>
                <Label htmlFor="su-password">密碼（至少 6 位）</Label>
                <Input
                  id="su-password"
                  type="password"
                  placeholder="••••••"
                  value={suPassword}
                  onChange={e => setSuPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
              <div>
                <Label htmlFor="su-confirm">確認密碼</Label>
                <Input
                  id="su-confirm"
                  type="password"
                  placeholder="••••••"
                  value={suConfirm}
                  onChange={e => setSuConfirm(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
              {suError && <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded p-2">{suError}</p>}
              <Button type="submit" disabled={suLoading} className="w-full bg-amber-600 hover:bg-amber-700 text-white">
                {suLoading ? '註冊中...' : '註冊'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

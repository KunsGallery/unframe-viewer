import { useEffect, useState } from 'react';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { auth, googleProvider } from '../../lib/firebase';
import { isAdminEmail } from '../../config/adminAccess';

const UNAUTHORIZED_MESSAGE = '이 Google 계정은 관리자 권한이 없습니다.';
const CONFIG_MISSING_MESSAGE = 'Firebase 설정이 완료되지 않았습니다. 운영 환경변수를 확인해주세요.';

export default function AdminGate({ firebaseConfigured, onBackToPreview, onAuthStatusChange, children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [status, setStatus] = useState(firebaseConfigured ? 'checking' : 'unavailable');
  const [message, setMessage] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      setStatus('unavailable');
      setCurrentUser(null);
      setMessage(CONFIG_MISSING_MESSAGE);
      onAuthStatusChange?.({
        status: 'unavailable',
        user: null,
        message: CONFIG_MISSING_MESSAGE,
      });
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCurrentUser(null);
        setStatus('signed-out');
        setMessage((currentMessage) => (currentMessage === UNAUTHORIZED_MESSAGE ? currentMessage : ''));
        onAuthStatusChange?.({
          status: 'signed-out',
          user: null,
          message: '',
        });
        return;
      }

      if (isAdminEmail(user.email)) {
        setCurrentUser(user);
        setStatus('allowed');
        setMessage('');
        onAuthStatusChange?.({
          status: 'allowed',
          user,
          message: '',
        });
        return;
      }

      setCurrentUser(null);
      setStatus('denied');
      setMessage(UNAUTHORIZED_MESSAGE);
      onAuthStatusChange?.({
        status: 'denied',
        user: null,
        message: UNAUTHORIZED_MESSAGE,
      });

      try {
        await signOut(auth);
      } catch (error) {
        console.warn('[UNFRAME] Google sign-out failed after admin denial.', error);
      }
    });

    return () => unsubscribe();
  }, [firebaseConfigured, onAuthStatusChange]);

  const handleGoogleLogin = async () => {
    if (!firebaseConfigured || !auth || !googleProvider) {
      setStatus('unavailable');
      setMessage(CONFIG_MISSING_MESSAGE);
      onAuthStatusChange?.({
        status: 'unavailable',
        user: null,
        message: CONFIG_MISSING_MESSAGE,
      });
      return;
    }

    setIsSigningIn(true);
    setMessage('');

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      if (error?.code === 'auth/popup-closed-by-user') {
        setMessage('Google 로그인 창이 닫혔습니다.');
      } else {
        console.warn('[UNFRAME] Google login failed.', error);
        setMessage('Google 로그인에 실패했습니다.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    if (!auth) {
      return;
    }

    try {
      await signOut(auth);
      setCurrentUser(null);
      setStatus('signed-out');
      setMessage('');
      onAuthStatusChange?.({
        status: 'signed-out',
        user: null,
        message: '',
      });
    } catch (error) {
      console.warn('[UNFRAME] Google sign-out failed.', error);
      setMessage('로그아웃에 실패했습니다.');
    }
  };

  if (status === 'allowed' && currentUser) {
    if (typeof children === 'function') {
      return children({
        currentUser,
        currentUserLabel: currentUser.email || currentUser.displayName || currentUser.uid || '',
        onLogout: handleLogout,
      });
    }

    return children;
  }

  return (
    <section className="admin-gate">
      <div className="admin-gate__copy">
        <p className="section-kicker">관리자 접근</p>
        <h1 className="admin-gate__title serif-title">UNFRAME Admin</h1>
        <p className="admin-gate__lede">Google 계정으로 로그인해주세요.</p>
        <p className="admin-gate__note">
          // NOTE: This email allowlist is a client-side UI gate only.
          // Firestore Rules must enforce actual response read permissions in production.
        </p>
      </div>

      <div className="admin-gate__panel">
        {!firebaseConfigured || !auth ? (
          <div className="admin-gate__warning">{CONFIG_MISSING_MESSAGE}</div>
        ) : null}

        {message ? <p className={`admin-gate__error ${status === 'denied' ? 'admin-gate__error--strong' : ''}`}>{message}</p> : null}

        {currentUser ? (
          <div className="admin-gate__session">
            <p className="admin-gate__session-label">현재 로그인 계정</p>
            <p className="admin-gate__session-value">{currentUser.email || currentUser.displayName || currentUser.uid || ''}</p>
            <div className="admin-gate__actions">
              <button type="button" className="secondary-button" onClick={onBackToPreview}>
                프리뷰로 이동
              </button>
              <button type="button" className="primary-button" onClick={handleLogout}>
                로그아웃
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="admin-gate__actions">
              <button type="button" className="secondary-button" onClick={onBackToPreview}>
                프리뷰로 이동
              </button>
              {!firebaseConfigured || !auth ? null : (
                <button type="button" className="primary-button" onClick={handleGoogleLogin} disabled={isSigningIn}>
                  {isSigningIn ? '로그인 중...' : 'Google로 관리자 로그인'}
                </button>
              )}
            </div>
            {status === 'checking' ? <p className="admin-gate__helper">Google 계정 상태를 확인하는 중입니다.</p> : null}
          </>
        )}
      </div>
    </section>
  );
}

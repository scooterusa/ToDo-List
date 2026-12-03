import {StrictMode} from 'react';
import {App} from '@wearables-ui-toolkit/mrbd';
import {ReactRouterNavigationProvider, ReactRouterPageTransition} from '@wearables-ui-toolkit/mrbd/react-router';
import {useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter, Route, Routes} from 'react-router-dom';
import {initStore} from './core';
import {installPinchScroll} from './gesture';
import {useSnap} from './hooks';
import {AddCategoryPage, AddItemPage} from './pages/AddPages';
import {CategoryPage} from './pages/CategoryPage';
import {DeleteCategoriesPage, DeleteItemsPage} from './pages/DeletePages';
import {GestureTestPage} from './pages/GestureTestPage';
import {HelpPage} from './pages/HelpPage';
import {HomePage} from './pages/HomePage';
import {LockedPage} from './pages/LockedPage';
import {SyncPage} from './pages/SyncPage';
import './styles.css';

initStore();

function Root() {
  const {key} = useSnap();
  useEffect(() => installPinchScroll(), []);
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <ReactRouterNavigationProvider>
        <App>
          {key === '' ? (
            <LockedPage />
          ) : (
          <ReactRouterPageTransition>
            {({location}) => (
              <Routes location={location}>
                <Route path="/" element={<HomePage />} />
                <Route path="/add" element={<AddCategoryPage />} />
                <Route path="/delete" element={<DeleteCategoriesPage />} />
                <Route path="/help" element={<HelpPage />} />
                <Route path="/sync" element={<SyncPage />} />
                <Route path="/gesture-test" element={<GestureTestPage />} />
                <Route path="/c/:cid" element={<CategoryPage />} />
                <Route path="/c/:cid/add" element={<AddItemPage />} />
                <Route path="/c/:cid/delete" element={<DeleteItemsPage />} />
                <Route path="*" element={<HomePage />} />
              </Routes>
            )}
          </ReactRouterPageTransition>
          )}
        </App>
      </ReactRouterNavigationProvider>
    </BrowserRouter>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root mount element');
createRoot(root).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);

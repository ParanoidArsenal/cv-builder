import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { PrintPage } from './pages/PrintPage';
function ListPage() { return <div>CV list (stub)</div>; }
function EditPage() { return <div>Editor (stub)</div>; }
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ListPage/>} />
        <Route path="/edit/:id" element={<EditPage/>} />
        <Route path="/print/:id" element={<PrintPage/>} />
      </Routes>
    </BrowserRouter>
  );
}

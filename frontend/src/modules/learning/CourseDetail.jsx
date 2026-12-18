import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import IframeViewer from '../../ui/IframeViewer';
import { useNavigate, useParams } from 'react-router-dom';
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Chip, Grid2 as Grid, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Paper, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import SlideshowIcon from '@mui/icons-material/Slideshow';
import DescriptionIcon from '@mui/icons-material/Description';
import TableChartIcon from '@mui/icons-material/TableChart';
import VideocamIcon from '@mui/icons-material/Videocam';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import ForumIcon from '@mui/icons-material/Forum';
import { CourseBanner, Empty, Meter, Section, StatusChip } from '../../ui/kit';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { find, rows, update } from '../../demo/db';
import { addDiscussion, allLessons, courseProgress, markLesson, myNote, prereqStatus, setCourseStatus, replyDiscussion, saveCourseStructure, saveNote, toggleBookmark, userName } from '../../demo/lms';
import ImageIcon from '@mui/icons-material/Image';
import LinkIcon from '@mui/icons-material/Link';
import { LIVE, db, nextId, persist } from '../../demo/db';
import api, { initCsrf } from '../../services/api';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';

const TYPE_ICON = { video: <PlayCircleIcon />, pdf: <PictureAsPdfIcon />, ppt: <SlideshowIcon />, docx: <DescriptionIcon />, sheet: <TableChartIcon />, live: <VideocamIcon />, image: <ImageIcon />, link: <LinkIcon /> };
const TYPE_LABEL = { video: 'Recorded video', pdf: 'PDF', ppt: 'Slides (PPT)', docx: 'Document (DOC/DOCX)', sheet: 'Spreadsheet', image: 'Image', link: 'External link', live: 'Live class link' };

function LessonNote({ lessonId }) {
  const [text, setText] = useState(() => myNote(lessonId)?.text || '');
  return (<Section title="My notes"><TextField fullWidth multiline minRows={3} placeholder="Write your notes for this lesson…" value={text} onChange={(e) => setText(e.target.value)} />
    <Button sx={{ mt: 1 }} onClick={async () => { await saveNote(lessonId, text); notify('Note saved'); }}>Save note</Button></Section>);
}

function Discussions({ course }) {
  useStore();
  const { role } = useAuth();
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState({});
  const threads = rows('discussions').filter((d) => d.course_id === course.id);
  return (
    <Section title="Discussions" icon={<ForumIcon />} action={<Button size="small" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Ask a question</Button>}>
      {threads.length ? threads.map((t) => (
        <Box key={t.id} mb={2} pb={2} borderBottom="1px solid" borderColor="divider">
          <Typography fontWeight={600}>{t.title}</Typography>
          <Typography variant="caption" color="text.secondary">{t.author} · {t.created_at}</Typography>
          <Typography variant="body2" mt={0.5}>{t.body}</Typography>
          {t.posts.map((p) => (
            <Box key={p.id} mt={1} ml={2} pl={1.5} borderLeft="3px solid" borderColor={p.role === 'faculty' ? 'primary.main' : 'divider'}>
              <Typography variant="caption" fontWeight={600}>{p.author}{p.role === 'faculty' && <Chip size="small" label="Trainer" color="primary" sx={{ ml: 1, height: 18 }} />}</Typography>
              <Typography variant="body2">{p.body}</Typography>
            </Box>
          ))}
          <Box display="flex" gap={1} mt={1} ml={2}>
            <TextField size="small" fullWidth placeholder={role === 'faculty' ? 'Answer this question…' : 'Write a reply…'} value={reply[t.id] || ''} onChange={(e) => setReply({ ...reply, [t.id]: e.target.value })} />
            <Button disabled={!reply[t.id]?.trim()} onClick={async () => { await run(() => replyDiscussion(t.id, reply[t.id].trim()), 'Reply posted'); setReply({ ...reply, [t.id]: '' }); }}>Reply</Button>
          </Box>
        </Box>
      )) : <Empty text="No questions yet. Start the discussion." art="chat" />}
      <FormDialog open={open} title="Ask a question" onClose={() => setOpen(false)} submitLabel="Post"
        fields={[{ name: 'title', label: 'Question', required: true }, { name: 'body', label: 'Details', type: 'textarea', required: true }]}
        onSubmit={async (f) => { await addDiscussion(course.id, f.title, f.body); notify('Question posted'); setOpen(false); }} />
    </Section>
  );
}

/* Reading material shown inside the iframe viewer for document lessons. */
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function readingDoc(l, course) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  body{font-family:Inter,Segoe UI,system-ui,sans-serif;margin:0;color:#1E1B4B;background:#F8FAFF;font-weight:400}
  .page{max-width:760px;margin:28px auto;background:#fff;border:1px solid #E5EAF2;border-radius:12px;padding:36px 44px;box-shadow:0 8px 24px rgba(30,27,75,.06);animation:in .5s ease}
  @keyframes in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
  .tag{display:inline-block;background:#EEF2FF;color:#4F46E5;border-radius:99px;padding:4px 12px;font-size:12px;font-weight:600}
  h1{font-size:24px;font-weight:600;margin:14px 0 4px} .crumb{color:#64748B;font-size:13px}
  h2{font-size:16px;font-weight:600;margin-top:26px;color:#4F46E5} li{margin:6px 0;line-height:1.6} p{line-height:1.7}
  .note{background:#FFE4E6;border-radius:8px;padding:12px 14px;font-size:13px;margin-top:24px}
  </style></head><body><div class="page">
  <span class="tag">${esc(TYPE_LABEL[l.type])} · ${esc(l.minutes)} min</span>
  <h1>${esc(l.title)}</h1><div class="crumb">${esc(course.title)} › ${esc(l.subject)} › ${esc(l.module)} › ${esc(l.chapter)}</div>
  <h2>Learning objectives</h2><ul><li>Understand the core ideas of <b>${esc(l.title)}</b>.</li><li>Apply them to placement-style practice questions.</li><li>Recognise common mistakes and how to avoid them.</li></ul>
  <h2>Summary</h2><p>This ${esc(TYPE_LABEL[l.type]).toLowerCase()} covers <b>${esc(l.title)}</b> as part of <b>${esc(l.chapter)}</b>. Read it fully, then mark the lesson complete and attempt the related practice set.</p>
  ${l.file_name ? `<p>Attached file: <b>${esc(l.file_name)}</b></p>` : ''}
  ${l.file_name && !l.material_id ? `<div class="note">The file itself is not attached to this lesson. Ask your trainer to upload it again.</div>` : ''}
  </div></body></html>`;
}

/* The uploaded file of a lesson, served by the API (students only get files of their own courses) */
const materialUrl = (id, download = false) => `/api/materials/${id}/view${download ? '?download=1' : ''}`;
const sizeText = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
/* Slides, Word and Excel files cannot be drawn by the browser itself: show the file and let the student download it */
function FileCard({ l }) {
  return (
    <Box sx={{ minHeight: 300, display: 'grid', placeItems: 'center', p: 3, textAlign: 'center', bgcolor: 'action.hover' }}>
      <Box sx={{ '& svg': { fontSize: 56, color: 'primary.main' } }}>
        {TYPE_ICON[l.type]}
        <Typography fontWeight={600} mt={1}>{l.file_name || l.title}</Typography>
        <Typography variant="body2" color="text.secondary">{TYPE_LABEL[l.type]}{l.file_size ? ` · ${sizeText(l.file_size)}` : ''}</Typography>
        <Button variant="contained" sx={{ mt: 2 }} href={materialUrl(l.material_id, true)}>Download file</Button>
      </Box>
    </Box>
  );
}

/* Student: lesson player with progress and bookmarks */
function Player({ course }) {
  useStore();
  const { user } = useAuth();
  const lessons = useMemo(() => allLessons(course), [course]);
  const done = new Set(rows('lesson_progress').filter((p) => p.student_id === user.id).map((p) => p.lesson_id));
  const marks = new Set(rows('bookmarks').filter((b) => b.student_id === user.id).map((b) => b.lesson_id));
  const [cur, setCur] = useState(() => (lessons.find((l) => !done.has(l.id)) || lessons[0])?.id);
  const l = lessons.find((x) => x.id === cur) || lessons[0];
  const idx = lessons.indexOf(l);
  const p = courseProgress(course.id, user.id);
  if (!l) return <Paper><Empty text="This course has no lessons yet." /></Paper>;
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, lg: 8 }}>
        <Paper sx={{ overflow: 'hidden', mb: 2.5 }}>
          <AnimatePresence mode="wait">
            <motion.div key={l.id} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.3 }}>
              {(['video', 'link'].includes(l.type) && l.url) ? <IframeViewer src={l.url} title={l.title} height={380} />
                : l.material_id && l.type === 'pdf' ? <IframeViewer plain src={materialUrl(l.material_id)} title={l.title} height={560} />
                : l.material_id && ['ppt', 'docx', 'sheet'].includes(l.type) ? <FileCard l={l} />
                : ['pdf', 'ppt', 'docx', 'sheet'].includes(l.type) ? <IframeViewer srcDoc={readingDoc(l, course)} title={`${l.title} (${TYPE_LABEL[l.type]})`} height={380} />
                : l.type === 'image' && l.url ? <Box className="zoom-media" sx={{ height: 380, bgcolor: 'text.primary' }}><Box component="img" src={l.url} alt={l.title} sx={{ width: '100%', height: '100%', objectFit: 'contain' }} /></Box>
                : (
                <Box className="gradient-move" sx={{ height: 380, display: 'grid', placeItems: 'center', color: '#fff', background: 'linear-gradient(135deg,#1E1B4B,#4F46E5,#3B1F7A)', textAlign: 'center', p: 3 }}>
                  <Box sx={{ '& svg': { fontSize: 64 } }}>
                    <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 2.2, repeat: Infinity }} style={{ display: 'inline-block' }}>{TYPE_ICON[l.type]}</motion.div>
                    <Typography variant="h6" mt={1}>{l.title}</Typography>
                    <Typography variant="body2" sx={{ opacity: 0.8 }}>{TYPE_LABEL[l.type]} · {l.minutes} min{l.type === 'live' && ' · opens the live class link'}</Typography>
                    {l.type === 'live' && <Button variant="contained" sx={{ mt: 2, bgcolor: 'background.paper', color: '#4F46E5' }} href={l.url} target="_blank" rel="noopener">Join live class</Button>}
                    {l.type === 'video' && <Typography variant="caption" display="block" mt={1} sx={{ opacity: 0.8 }}>Faculty can add a YouTube, Vimeo or Drive link to play this video here.</Typography>}
                  </Box>
                </Box>
              )}
            </motion.div>
          </AnimatePresence>
          <Box p={2} display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <Box flexGrow={1}><Typography fontWeight={600}>{l.title}</Typography><Typography variant="caption" color="text.secondary">{l.subject} › {l.module} › {l.chapter}</Typography></Box>
            <Tooltip title={marks.has(l.id) ? 'Remove bookmark' : 'Bookmark'}><IconButton color="primary" onClick={async () => notify((await toggleBookmark(l.id)) ? 'Bookmarked' : 'Bookmark removed')}>{marks.has(l.id) ? <BookmarkIcon /> : <BookmarkBorderIcon />}</IconButton></Tooltip>
            <Button disabled={idx === 0} onClick={() => setCur(lessons[idx - 1].id)}>Previous</Button>
            {done.has(l.id)
              ? <Button color="success" startIcon={<CheckCircleIcon />} onClick={() => markLesson(l.id, false)}>Completed</Button>
              : <Button variant="contained" onClick={async () => { await markLesson(l.id, true); notify('Lesson completed'); if (idx < lessons.length - 1) setCur(lessons[idx + 1].id); }}>Mark complete</Button>}
            <Button variant="outlined" disabled={idx === lessons.length - 1} onClick={() => setCur(lessons[idx + 1].id)}>Next</Button>
          </Box>
        </Paper>
        <Box mb={2.5}><LessonNote key={l.id} lessonId={l.id} /></Box>
        <Discussions course={course} />
      </Grid>
      <Grid size={{ xs: 12, lg: 4 }}>
        <Section title="Course content" action={<Chip label={`${p}%`} color="primary" />}>
          <Meter value={p} />
          {course.subjects.map((s) => s.modules.map((m) => (
            <Accordion key={s.name + m.name} defaultExpanded={m.chapters.some((ch) => ch.lessons.some((x) => x.id === l.id))} disableGutters elevation={0} sx={{ '&:before': { display: 'none' }, border: '1px solid', borderColor: 'divider', borderRadius: '10px !important', mt: 1 }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography variant="body2" fontWeight={600}>{m.name}</Typography></AccordionSummary>
              <AccordionDetails sx={{ p: 0 }}>
                <List dense disablePadding>
                  {m.chapters.flatMap((ch) => ch.lessons.map((x) => (
                    <ListItemButton key={x.id} selected={x.id === l.id} onClick={() => setCur(x.id)}>
                      <ListItemIcon sx={{ minWidth: 32, color: done.has(x.id) ? 'success.main' : 'primary.main' }}>{done.has(x.id) ? <CheckCircleIcon fontSize="small" /> : TYPE_ICON[x.type]}</ListItemIcon>
                      <ListItemText primary={x.title} secondary={`${ch.name} · ${x.minutes} min`} primaryTypographyProps={{ fontSize: 13.5 }} />
                      {marks.has(x.id) && <BookmarkIcon fontSize="small" color="primary" />}
                    </ListItemButton>
                  )))}
                </List>
              </AccordionDetails>
            </Accordion>
          )))}
        </Section>
      </Grid>
    </Grid>
  );
}

/* Staff: course builder with versioning, prerequisites and LMS material upload */
function Builder({ course, write, canUpload }) {
  useStore();
  const [tree, setTree] = useState(() => JSON.parse(JSON.stringify(course.subjects)));
  const [add, setAdd] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [info, setInfo] = useState(null);
  const change = (fn) => { const t = JSON.parse(JSON.stringify(tree)); fn(t); setTree(t); setDirty(true); };
  const nextLessonId = () => Math.max(0, ...rows('courses').flatMap((c) => allLessons(c).map((l) => l.id)), ...allLessons({ subjects: tree }).map((l) => l.id)) + 1;
  const editable = write || canUpload;

  const FILE_TYPE = { pdf: 'pdf', ppt: 'ppt', pptx: 'ppt', doc: 'docx', docx: 'docx', xls: 'sheet', xlsx: 'sheet' };
  const addItem = async (f) => {
    const { level, si, mi, ci } = add;
    let file = {};
    if (level === 'lesson' && f.file instanceof File) {
      if (!LIVE) file = { file_name: f.file.name }; // the offline demo has no file store: the name is kept
      else {
        const body = new FormData(); body.append('file', f.file); body.append('course_id', String(course.id));
        try { await initCsrf(); const { data } = await api.post('/materials', body); file = { material_id: data.material.id, file_name: data.material.file_name, file_size: data.material.size, type: data.material.type }; }
        catch (e) { throw new Error(e?.response?.data?.error || 'The file could not be uploaded'); }
      }
      if (!file.type) file.type = FILE_TYPE[f.file.name.split('.').pop().toLowerCase()] || f.type;
    }
    change((t) => {
      if (level === 'subject') t.push({ name: f.name, modules: [] });
      if (level === 'module') t[si].modules.push({ name: f.name, chapters: [] });
      if (level === 'chapter') t[si].modules[mi].chapters.push({ name: f.name, lessons: [] });
      if (level === 'lesson') t[si].modules[mi].chapters[ci].lessons.push({ id: nextLessonId(), title: f.name, type: file.type || f.type, minutes: Number(f.minutes) || 10, url: f.url || '', file_name: file.file_name || f.file_name || '', ...(file.material_id ? { material_id: file.material_id, file_size: file.file_size } : {}) });
    });
    setAdd(null);
  };
  const publish = async () => {
    if (!await confirm({ title: `Publish version ${course.version + 1}?`, text: 'Students see the new structure straight away. The previous version stays in the history.', ok: 'Publish version' })) return;
    if (await run(() => saveCourseStructure(course.id, tree, 'Structure updated'), 'New version published')) setDirty(false);
  };
  const del = (fn) => async () => { if (await confirm({ title: 'Remove this item?', text: 'It is removed from the next version. Older versions keep it.', ok: 'Remove', danger: true })) change(fn); };

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, lg: 8 }}>
        <Section title="Curriculum" action={editable && <Box display="flex" gap={1}>
          {write && <Button size="small" startIcon={<AddIcon />} onClick={() => setAdd({ level: 'subject' })}>Subject</Button>}
          <Button size="small" variant="contained" disabled={!dirty} onClick={publish}>Publish v{course.version + 1}</Button></Box>}>
          {dirty && <Alert severity="info" sx={{ mb: 2 }}>You have unpublished changes.</Alert>}
          {tree.map((s, si) => (
            <Box key={si} mb={2}>
              <Box display="flex" alignItems="center" gap={1}><Chip label="Subject" size="small" color="primary" /><Typography fontWeight={600} flexGrow={1}>{s.name}</Typography>
                {write && <><Button size="small" onClick={() => setAdd({ level: 'module', si })}>+ Module</Button><IconButton size="small" onClick={del((t) => t.splice(si, 1))}><DeleteIcon fontSize="small" /></IconButton></>}</Box>
              {s.modules.map((m, mi) => (
                <Accordion key={mi} disableGutters elevation={0} defaultExpanded={mi === 0} sx={{ '&:before': { display: 'none' }, border: '1px solid', borderColor: 'divider', borderRadius: '10px !important', mt: 1, ml: 2 }}>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography variant="body2" fontWeight={600} flexGrow={1}>Module · {m.name}</Typography></AccordionSummary>
                  <AccordionDetails>
                    {editable && <Box display="flex" gap={1} mb={1}><Button size="small" onClick={() => setAdd({ level: 'chapter', si, mi })}>+ Chapter</Button>{write && <Button size="small" color="error" onClick={del((t) => t[si].modules.splice(mi, 1))}>Remove module</Button>}</Box>}
                    {m.chapters.map((ch, ci) => (
                      <Box key={ci} mb={1.5}>
                        <Box display="flex" alignItems="center" gap={1}><Typography variant="body2" fontWeight={600} flexGrow={1}>Chapter · {ch.name}</Typography>
                          {editable && <Button size="small" startIcon={<AddIcon />} onClick={() => setAdd({ level: 'lesson', si, mi, ci })}>Lesson / material</Button>}</Box>
                        {ch.lessons.map((x, li) => (
                          <Box key={x.id} display="flex" alignItems="center" gap={1} pl={2} py={0.5} sx={{ '& svg': { color: 'primary.main', fontSize: 18 } }}>
                            {TYPE_ICON[x.type]}<Typography variant="body2" flexGrow={1}>{x.title}</Typography><Typography variant="caption" color="text.secondary">{TYPE_LABEL[x.type]} · {x.minutes} min{x.file_name ? ` · ${x.file_name}` : ''}</Typography>
                            {editable && <IconButton size="small" onClick={del((t) => t[si].modules[mi].chapters[ci].lessons.splice(li, 1))}><DeleteIcon fontSize="small" /></IconButton>}
                          </Box>
                        ))}
                      </Box>
                    ))}
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>
          ))}
        </Section>
      </Grid>
      <Grid size={{ xs: 12, lg: 4 }}>
        <Box display="grid" gap={2.5}>
          <Section title="Course details">
            {[['Code', course.code], ['Track', course.track], ['Department', course.department], ['Faculty', userName(course.faculty_id)], ['Lessons', allLessons({ subjects: tree }).length], ['Status', <StatusChip status={course.status} />]].map(([k, v]) => (
              <Box key={k} display="flex" justifyContent="space-between" py={0.7} borderBottom="1px solid" borderColor="divider"><Typography variant="body2" color="text.secondary">{k}</Typography><Typography variant="body2" component="div" fontWeight={500}>{v}</Typography></Box>
            ))}
            {course.description && <Typography variant="body2" mt={1.5}>{course.description}</Typography>}
            {course.objectives && <Typography variant="body2" mt={1} color="text.secondary"><b>Objectives:</b> {course.objectives}</Typography>}
            {(course.outcomes || []).length > 0 && <Box display="flex" gap={0.5} flexWrap="wrap" mt={1}>{course.outcomes.map((o) => <Chip key={o} size="small" color="primary" variant="outlined" label={o} />)}</Box>}
            <Typography variant="body2" mt={1} color="text.secondary">Duration {course.duration_hours || '—'} h · complete {course.completion || 100}% of lessons to finish</Typography>
            <Typography variant="body2" mt={1.5} mb={0.5} color="text.secondary">Prerequisites</Typography>
            <Box display="flex" gap={0.5} flexWrap="wrap">{course.prerequisites.length ? course.prerequisites.map((id) => <Chip key={id} size="small" label={find('courses', id)?.title} />) : <Typography variant="body2">None</Typography>}</Box>
            {write && <Button fullWidth sx={{ mt: 2 }} variant="outlined" onClick={() => setInfo({ description: course.description || '', objectives: course.objectives || '', duration_hours: course.duration_hours || '', completion: course.completion || 100, outcomes: course.outcomes || [], prerequisites: course.prerequisites || [], batches: rows('batch_courses').filter((b) => b.course_id === course.id).map((b) => b.batch_id) })}>Edit details & batches</Button>}
            {write && (
              <Button fullWidth sx={{ mt: 1 }} variant={course.status === 'published' ? 'outlined' : 'contained'} onClick={async () => {
                const next = course.status === 'published' ? 'draft' : 'published';
                if (await confirm({ title: next === 'published' ? 'Publish this course?' : 'Move back to draft?', text: next === 'published' ? 'Assigned batches can start it.' : 'Students lose access until it is published again.', ok: next === 'published' ? 'Publish' : 'Unpublish', danger: next === 'draft' }))
                  await run(() => setCourseStatus(course.id, next), next === 'published' ? 'Published · assigned batches notified' : 'Moved to draft');
              }}>{course.status === 'published' ? 'Unpublish' : 'Publish course'}</Button>
            )}
          </Section>
          <Section title="Version history">
            {rows('versions').filter((v) => v.course_id === course.id).sort((a, b) => b.version - a.version).map((v) => (
              <Box key={v.id} display="flex" justifyContent="space-between" py={0.7} borderBottom="1px solid" borderColor="divider"><Typography variant="body2" fontWeight={600}>v{v.version}</Typography><Typography variant="caption" color="text.secondary">{v.note} · {v.published_at}</Typography></Box>
            ))}
          </Section>
        </Box>
      </Grid>
      <Grid size={12}><Discussions course={course} /></Grid>
      <FormDialog open={Boolean(info)} title="Course details" initial={info || {}} onClose={() => setInfo(null)} maxWidth="md"
        fields={[{ name: 'description', label: 'Description', type: 'textarea' }, { name: 'objectives', label: 'Objectives', type: 'textarea' }, { name: 'duration_hours', label: 'Duration (hours)', type: 'number', min: 1, half: true },
          { name: 'completion', label: 'Completion criteria (% of lessons)', type: 'number', min: 1, max: 100, half: true }, { name: 'outcomes', label: 'Skill outcomes', type: 'tags' },
          { name: 'prerequisites', label: 'Prerequisites', type: 'multiselect', options: rows('courses').filter((c) => c.id !== course.id).map((c) => ({ value: c.id, label: c.title })) },
          { name: 'batches', label: 'Assigned batches', type: 'multiselect', options: rows('batches').map((b) => ({ value: b.id, label: b.name })) }]}
        onSubmit={async (f) => {
          if (!await confirm({ title: 'Save course details?', ok: 'Save' })) return;
          update('courses', course.id, { description: f.description, objectives: f.objectives, duration_hours: Number(f.duration_hours) || 0, completion: Number(f.completion) || 100, outcomes: f.outcomes || [], prerequisites: f.prerequisites || [] }, 'courses.update');
          const d = db(); d.batch_courses = d.batch_courses.filter((b) => b.course_id !== course.id || (f.batches || []).includes(b.batch_id));
          (f.batches || []).forEach((b) => { if (!d.batch_courses.some((x) => x.course_id === course.id && x.batch_id === b)) d.batch_courses.push({ id: nextId('batch_courses'), college_id: course.college_id, batch_id: b, course_id: course.id }); });
          persist(); notify('Course saved'); setInfo(null);
        }} />
      <FormDialog open={Boolean(add)} title={`Add ${add?.level}`} onClose={() => setAdd(null)} submitLabel="Add" initial={{ type: 'video', minutes: 15 }} onSubmit={addItem}
        fields={add?.level === 'lesson' ? [{ name: 'name', label: 'Lesson title', required: true }, { name: 'type', label: 'Material type', type: 'select', options: Object.entries(TYPE_LABEL).map(([v, l]) => ({ value: v, label: l })), required: true, half: true },
          { name: 'minutes', label: 'Duration (min)', type: 'number', min: 1, max: 300, half: true }, { name: 'url', label: 'Video, web page or live-class link (optional)', help: 'YouTube, Vimeo, Google Drive and web links play inside the lesson' }, { name: 'file', type: 'file', label: 'No file chosen', accept: '.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx', exts: ['pdf', 'ppt', 'pptx', 'doc', 'docx', 'xls', 'xlsx'], maxBytes: 20 * 1024 * 1024, help: 'PDF, PowerPoint, Word or Excel, up to 20 MB. PDFs open inside the lesson; other files can be downloaded.' }]
          : [{ name: 'name', label: `${add?.level} name`, required: true }]} />
    </Grid>
  );
}

export default function CourseDetail() {
  useStore();
  const { id } = useParams();
  const navigate = useNavigate();
  const { role, user } = useAuth();
  const course = find('courses', id);
  if (!course) return <Paper><Empty text="Course not found." /></Paper>;
  return (
    <Box>
      <Paper sx={{ overflow: 'hidden', mb: 2.5, display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>
        <Box sx={{ width: { md: 320 }, flexShrink: 0 }}><CourseBanner course={course} height={150} /></Box>
        <Box p={2.5}>
          <Typography variant="h5">{course.title}</Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5}>{userName(course.faculty_id)} · {course.department} · {course.track} · version {course.version}</Typography>
          <Box display="flex" gap={1} mt={1.5} flexWrap="wrap"><StatusChip status={course.status} /><Chip size="small" variant="outlined" label={`${allLessons(course).length} lessons`} /><Chip size="small" variant="outlined" label={`${rows('batch_courses').filter((b) => b.course_id === course.id).length} batches`} /></Box>
        </Box>
      </Paper>
      {role === 'student' && prereqStatus(course, user.id).locked ? (
        <Alert severity="warning" sx={{ mt: 1 }}>This course unlocks after you complete: {prereqStatus(course, user.id).missing.map((x) => `${x.title} (${x.p}% done, ${x.need}% needed)`).join(', ')}.</Alert>
      ) : role === 'student' ? <Player course={course} /> : <Builder course={course} write={can(role, 'courses.manage', 'write') && (role !== 'faculty' || course.faculty_id === user.id)} canUpload={can(role, 'content.upload', 'write') && (role !== 'faculty' || course.faculty_id === user.id)} />}
    </Box>
  );
}

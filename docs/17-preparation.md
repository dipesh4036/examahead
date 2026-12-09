# 17 — Preparation Overview, Syllabus & Question Papers

## Routes
- `/preparation` (`PreparationOverviewView`) — Personalized preparation dashboard prioritizing examinations from `trackedExamIds` and `appliedIds`, showing days remaining, relevant syllabi, recent resources (`recentResourceIds`), and recommended official portals.
- `/preparation/syllabus` (`SyllabusLibraryView`) — Filterable, searchable, sortable syllabus library with stage summaries, official PDF links, and bookmarks.
- `/preparation/syllabus/[slug]` (`SyllabusDetailView`) — Stage tabs (`Prelims`, `Mains`), marks distribution, duration, negative marking, subject-wise & topic-wise syllabus, and the **isolated P1 Topic Completion Tracker** (`completedTopicIds` persisted locally in `localStorage`).
- `/preparation/papers` (`PapersLibraryView`) — Searchable question paper library by exam name, authority, year, subject, and stage, linking strictly to official board portals and answer key status without fabricating PDFs.

## Contracts & Future Backend Notes
- `src/features/preparation/types.ts` defines `ExamSyllabus`, `QuestionPaper`, and `CommonSyllabusMapping` (partial POC contract reserved for future cross-exam topic comparison).
- Future backend integration should replace `MOCK_SYLLABI` and `MOCK_PAPERS` with verified official PDF URLs, SHA-256 checksums, and authenticated sync for `completedTopicIds` and `savedResourceIds`.

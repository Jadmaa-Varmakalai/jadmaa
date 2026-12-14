import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { SEO } from '../components/common/SEO';
import { CourseCard, isOnlineCourse } from '../components/courses/CourseCard';
import { Search, Filter, BookOpen, Video, MapPin, Layers, X } from 'lucide-react';
import { courseApi } from '../lib/api/courseApi';
import { PageHeader } from '../components/common/PageHeader';
import { useSiteContent } from '../context/SiteContentContext';
import { ScrollReveal } from '../components/ScrollReveal';
import type { Course } from '../types';

export const Courses: React.FC = () => {
  const navigate = useNavigate();
  const { content } = useSiteContent();
  const coursesCopy = content.courses;
  const [courses, setCourses] = useState<Course[]>(() => courseApi.getCachedCourses());
  const [loading, setLoading] = useState(() => courseApi.getCachedCourses().length === 0);
  const [error, setError] = useState('');
  
  // Format filter: 'all' | 'online' | 'branch'
  const [trainingFilter, setTrainingFilter] = useState<'all' | 'online' | 'branch'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLevel, setSelectedLevel] = useState<string>('All');

  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState<string>(() => searchParams.get('q') || searchParams.get('search') || '');

  // Synchronize state when URL query params change
  useEffect(() => {
    const q = searchParams.get('q') || searchParams.get('search') || '';
    if (q !== searchQuery) {
      setSearchQuery(q);
    }
  }, [searchParams]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    const newParams = new URLSearchParams(searchParams);
    if (value.trim()) {
      newParams.set('q', value.trim());
    } else {
      newParams.delete('q');
      newParams.delete('search');
    }
    setSearchParams(newParams, { replace: true });
  };

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const data = await courseApi.getCourses();
        if (data && data.length > 0) {
          setCourses(data);
          setError('');
        }
      } catch (err: any) {
        if (courses.length === 0) {
          setError(err.message || 'Failed to load courses');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  const categories = ['All', 'Varmakalai', 'Self-Defence', 'Kids', 'Fitness'];
  const levels = ['All', 'Beginner', 'Intermediate', 'All Levels'];

  const normalizeCat = (cat: string) => cat.toLowerCase().replace(/[\s-_]/g, '');

  const filteredCourses = courses.filter(course => {
    // Training mode filter
    if (trainingFilter === 'online' && !isOnlineCourse(course)) return false;
    if (trainingFilter === 'branch' && isOnlineCourse(course)) return false;

    // Category filter
    const matchesCategory = selectedCategory === 'All' || 
      normalizeCat(course.category || '') === normalizeCat(selectedCategory);

    // Level filter
    const matchesLevel = selectedLevel === 'All' || course.level === selectedLevel;

    // Search query
    const query = searchQuery.trim().toLowerCase();
    const instructorName = typeof course.instructor === 'object' && course.instructor ? ((course.instructor as any).name || (course.instructor as any).displayName || '') : '';
    const matchesSearch = !query ||
      (course.title || '').toLowerCase().includes(query) || 
      (course.description || '').toLowerCase().includes(query) ||
      (course.category || '').toLowerCase().includes(query) ||
      (course.subtitle || '').toLowerCase().includes(query) ||
      instructorName.toLowerCase().includes(query);

    return matchesCategory && matchesLevel && matchesSearch;
  });

  const onlineCourses = filteredCourses.filter(c => isOnlineCourse(c));
  const branchCourses = filteredCourses.filter(c => !isOnlineCourse(c));

  return (
    <>
      <SEO 
        title="Varmakalai Courses & Certification Online | JADMAA Academy"
        description="Enroll in authentic Varmakalai online courses, foundational vital points training, and in-person branch programs in Thanjavur, Kumbakonam & Ariyalur."
        keywords="varmakalai course online, learn varma points, varmakalai certification, tamil traditional martial arts course, adimurai training"
        url="/courses"
      />

      {/* Page Header */}
      <PageHeader
        title={coursesCopy.title}
        subtitle={
          <>
            <span>
              Learn the fundamentals of Varma Kalai, including self-defence techniques, traditional striking and gripping methods, physical fitness, and flexibility exercises. Develop mental focus and inner balance through Varma meditation.
            </span>
            <span className="block mt-2 font-semibold text-[#2B2521]">
              Age Eligibility: 8 years and above.
            </span>
          </>
        }
      />

      {/* Course Catalog Content */}
      <section className="py-10 sm:py-12 bg-[#F2EDE4] border-b border-jadmaa-border">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-6 sm:space-y-8">
          {loading ? (
            <div className="py-24 text-center text-jadmaa-textMuted flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-3 border-[#B12B2B] border-t-transparent rounded-full animate-spin" />
              <span className="font-medium text-sm">Loading course catalog...</span>
            </div>
          ) : error ? (
            <div className="py-20 text-center bg-red-50 rounded-2xl border border-red-200 text-red-600 space-y-2">
              <p className="font-bold">Error loading course catalog</p>
              <p className="text-sm">{error}</p>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="py-20 text-center bg-white rounded-2xl border border-dashed border-jadmaa-border space-y-3">
              <BookOpen className="w-10 h-10 text-gray-400 mx-auto" />
              <h3 className="font-heading font-extrabold text-lg text-jadmaa-charcoal">
                {coursesCopy.emptyTitle}
              </h3>
              <p className="text-sm text-jadmaa-textMuted max-w-md mx-auto">
                {coursesCopy.emptyDescription}
              </p>
              <button
                onClick={() => { setTrainingFilter('all'); setSelectedCategory('All'); setSelectedLevel('All'); handleSearchChange(''); }}
                className="px-4 py-2 text-sm font-bold text-jadmaa-red hover:underline"
              >
                Reset All Filters
              </button>
            </div>
          ) : trainingFilter === 'all' ? (
            /* ALL PROGRAMS VIEW: Clearly Separated Sections */
            <div className="space-y-12 sm:space-y-16">
              
              {/* 1. Recorded Online Courses Section */}
              {onlineCourses.length > 0 && (
                <div className="space-y-6">
                  <div className="border-b border-[#E8DDD0] pb-4">
                    <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold uppercase tracking-wider">
                      <Video className="w-4 h-4" />
                      <span>{coursesCopy.onlineSectionEyebrow}</span>
                    </div>
                    <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#1F2937] mt-1">
                      {coursesCopy.onlineSectionTitle}
                    </h2>
                    <p className="text-sm sm:text-base text-[#4B5563] mt-1 max-w-3xl">
                      {coursesCopy.onlineSectionDescription}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
                    {onlineCourses.map((course, idx) => (
                      <ScrollReveal key={course.id} desktopDelayMs={(idx % 4) * 100} className="flex h-full">
                        <CourseCard course={course} />
                      </ScrollReveal>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. In-Person Branch Training Section */}
              {branchCourses.length > 0 && (
                <div className="space-y-6">
                  <div className="border-b border-[#E8DDD0] pb-4" data-aos="fade-up">
                    <div className="flex items-center gap-2 text-[#B12B2B] text-xs font-bold uppercase tracking-wider">
                      <MapPin className="w-4 h-4" />
                      <span>{coursesCopy.branchSectionEyebrow}</span>
                    </div>
                    <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#1F2937] mt-1">
                      {coursesCopy.branchSectionTitle}
                    </h2>
                    <p className="text-sm sm:text-base text-[#4B5563] mt-1 max-w-3xl">
                      {coursesCopy.branchSectionDescription}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
                    {branchCourses.map((course, idx) => (
                      <ScrollReveal key={course.id} desktopDelayMs={(idx % 4) * 100} className="flex h-full">
                        <CourseCard course={course} />
                      </ScrollReveal>
                    ))}
                  </div>
                </div>
              )}

            </div>
          ) : (
            /* FILTERED VIEW (EITHER ONLINE OR BRANCH ONLY) */
            <div className="space-y-6">
              <div className="border-b border-[#E8DDD0] pb-4" data-aos="fade-up">
                <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#1F2937]">
                  {trainingFilter === 'online' ? coursesCopy.onlineSectionTitle : coursesCopy.branchSectionTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#4B5563] mt-1">
                  {trainingFilter === 'online'
                    ? coursesCopy.onlineSectionDescription
                    : coursesCopy.branchSectionDescription}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
                {filteredCourses.map((course, idx) => (
                  <ScrollReveal key={course.id} desktopDelayMs={(idx % 4) * 100} className="flex h-full">
                    <CourseCard course={course} />
                  </ScrollReveal>
                ))}
              </div>
            </div>
          )}

        </div>
      </section>

      {/* Offline Classes Section (Distinct Alternating Background) */}
      <section className="py-12 sm:py-16 bg-[#FAF6F0] border-b border-jadmaa-border text-left">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-5">
          <div className="border-b border-[#E8DDD0] pb-4">
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#1F2937]">
              Offline Classes
            </h2>
            <p className="text-sm sm:text-base text-[#4B5563] mt-1.5 max-w-3xl leading-relaxed">
              Join hands-on, in-person Varmakalai training at our Thanjavur, Kumbakonam, and Ariyalur branches under direct master guidance.
            </p>
          </div>

          <ul className="list-disc pl-6 space-y-2.5 text-base text-[#2B2521] font-body">
            {[
              'Varma Basic Training',
              'Self-Defence Training',
              'Fitness Training',
              'Varma vital points Training',
              'Weight Loss Training',
            ].map((program) => (
              <li key={program}>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/contact?type=offline&program=${encodeURIComponent(program)}#enquiry-form`)
                  }
                  className="font-bold text-[#2B2521] hover:underline text-left cursor-pointer bg-transparent border-0 p-0"
                >
                  {program}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
};

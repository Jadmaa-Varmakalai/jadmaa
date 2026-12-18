import React, { createContext, useContext, useMemo } from 'react';
import { useSettings } from './SettingsContext';
import { mockBranches } from '../data/branches';
import { sanitizePlainCmsText } from '../utils/richTextUtils';
import type { Branch } from '../types';

export interface SiteContentData {
  home: {
    hero: {
      eyebrow: string;
      title: string;
      subtitle: string;
      primaryCtaLabel: string;
      primaryCtaHref: string;
      secondaryCtaLabel: string;
      secondaryCtaHref: string;
    };
    stats: {
      traditionValue: string;
      traditionLabel: string;
      branchesValue: string;
      branchesLabel: string;
      coursesFallbackValue: string;
      coursesLabel: string;
      experienceValue: string;
      experienceLabel: string;
    };
    about: {
      title: string;
      paragraph1: string;
      paragraph2: string;
      ctaLabel: string;
    };
    training: {
      title: string;
      subtitle: string;
      description: string;
      highlights: string[];
      cards: Array<{
        id: string;
        title: string;
        items: string[];
      }>;
    };
    courses: {
      title: string;
      subtitle: string;
      viewAllLabel: string;
    };
    wellness: {
      title: string;
      description: string;
      ctaLabel: string;
      ctaHref: string;
      disclaimer: string;
      cards: Array<{
        id: string;
        title: string;
        items: string[];
      }>;
    };
    whyChoose: {
      title: string;
      description: string;
      ctaLabel: string;
      boxTitle: string;
      points: string[];
    };
    branches: {
      eyebrow: string;
      title: string;
      subtitle: string;
    };
    testimonials: {
      eyebrow: string;
      title: string;
    };
  };
  about: {
    eyebrow: string;
    title: string;
    tagline: string;
    introParagraphs: string[];
    founder: {
      heading: string;
      photoCaption: string;
      roleLabel: string;
      name: string;
      bio: string;
    };
    whyChooseHeading: string;
    whyChooseItems: string[];
    visionTitle: string;
    visionText: string;
    missionTitle: string;
    missionText: string;
    holisticTitle: string;
    holisticText: string;
    curriculumTitle: string;
    curriculumIntro: string;
    curriculumLevels: string[];
    curriculumOutro: string;
    sacredScience: {
      eyebrow: string;
      quote: string;
      description: string;
      expressionsLabel: string;
      expressionsList: string;
    };
    lineage: {
      eyebrow: string;
      description: string;
    };
    traditions: Array<{
      title: string;
      description: string;
    }>;
    ctaText: string;
    ctaButtonLabel: string;
  };
  courses: {
    eyebrow: string;
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyDescription: string;
    onlineSectionEyebrow: string;
    onlineSectionTitle: string;
    onlineSectionDescription: string;
    branchSectionEyebrow: string;
    branchSectionTitle: string;
    branchSectionDescription: string;
  };
  blog: {
    eyebrow: string;
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyDescription: string;
  };
  shop: {
    eyebrow: string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
  };
  contact: {
    branches: Branch[];
  };
}

interface SiteContentContextValue {
  content: SiteContentData;
}

const SiteContentContext = createContext<SiteContentContextValue | undefined>(undefined);

// Normalize known legacy spellings in public CMS copy without rewriting stored content.
function normalizeInstructorTitles(text: string): string {
  return text
    .replace(/\b(?:(?:Varma\s+)?Aasan\s+(?:Mr\.?\s+)?|Master\s+(?:Mr\.?\s+)?|Mr\.?\s+)?Bojagarajan\b/gi, 'Varma Aasan Bojagarajan')
    .replace(/\b(?:(?:Thalaimai\s+)?Aasan\s*,?\s*|Master\s+)?R\.\s*(?:Aasan\s+)?Rajendran\b/gi, 'தலைமை ஆசான் ஆர். ராஜேந்திரன்');
}

export const SiteContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings } = useSettings();

  const content = useMemo<SiteContentData>(() => {
    const clean = (key: string, fallback: string, multiline = false): string => {
      const raw = settings[key];
      if (!raw || !raw.trim()) return fallback;
      const sanitized = sanitizePlainCmsText(raw, multiline);
      const value = sanitized || fallback;
      return key.startsWith('home.') || key.startsWith('about.') ? normalizeInstructorTitles(value) : value;
    };

    return {
    home: {
      hero: {
        eyebrow: clean('home.hero.eyebrow', '1000+ Year Old Mother of Martial Arts'),
        title: clean('home.hero.title', 'Learn the Ancient Science of Varmakalai'),
        subtitle: clean(
          'home.hero.subtitle',
          'Empower your body, sharpen your mind, and preserve a timeless tradition through professional Varmakalai (Varma Kalai) martial arts training.',
          true
        ),
        primaryCtaLabel: clean('home.hero.cta1', 'Join Now'),
        primaryCtaHref: '/contact#enquiry-form',
        secondaryCtaLabel: clean('home.hero.cta2', 'Book Demo'),
        secondaryCtaHref: '/contact#enquiry-form',
      },
      stats: {
        traditionValue: clean('home.stats.tradition.value', '1000'),
        traditionLabel: clean('home.stats.tradition', 'Years of Tradition'),
        branchesValue: clean('home.stats.branches.value', '3'),
        branchesLabel: clean('home.stats.branches', 'Branches'),
        coursesFallbackValue: clean('home.stats.courses.value', '5'),
        coursesLabel: clean('home.stats.courses', 'Structured Courses'),
        experienceValue: clean('home.stats.experience.value', '10'),
        experienceLabel: clean('home.stats.experience', 'Years Aasan Experience'),
      },
      about: {
        title: (() => {
          const val = clean('home.about.title', 'About JADMAA Varmakalai');
          return val === 'Ancient Power. Modern Training.' ? 'About JADMAA Varmakalai' : val;
        })(),
        paragraph1: clean(
          'home.about.description',
          'JADMAA is dedicated to preserving and promoting the ancient Tamil martial art of Varmakalai (Varma Kalai / Varmakkalai) through structured, professional, and practical training. Our mission is to empower people of all ages with self-defence skills, physical fitness, discipline, confidence, and mental strength while preserving the rich cultural heritage passed down through generations.',
          true
        ),
        paragraph2: clean(
          'home.about.description_p2',
          'Our training programs are carefully designed for children, teenagers, women, and adults, combining traditional Varma techniques with modern teaching methods in a safe and supportive learning environment.',
          true
        ),
        ctaLabel: clean('home.about.cta', 'Learn More'),
      },
      training: {
        title: clean(
          'home.training.title_v2',
          clean('home.training.title', 'Martial Arts Training at JADMAA Varmakalai')
        ),
        subtitle: clean(
          'home.training.subtitle',
          'What we teach, who it is for, and what you gain from consistent practice.',
          true
        ),
        description: clean(
          'home.training.description',
          'At JADMAA, our authentic Varmakalai syllabus unites classical martial art discipline, vital point knowledge, effective self-defence techniques, and mental focus. Training is structured systematically from fundamentals to advanced applications under experienced Aasan guidance, ensuring safe practice for learners of all ages.',
          true
        ),
        highlights: [
          clean('home.training.highlight1', 'Authentic Tamil Lineage'),
          clean('home.training.highlight2', 'Certified Aasan Guidance'),
          clean('home.training.highlight3', 'Systematic Level Progression'),
          clean('home.training.highlight4', 'All Age Groups & Backgrounds'),
        ],
        cards: [
          {
            id: 'offer',
            title: 'What We Offer',
            items: [
              'Varmakalai Training',
              'Kids Self-Defence Training',
              'Adult Self-Defence Training',
              "Women's Self-Defence Program",
              'School Workshops',
              'College Workshops',
              'Corporate Self-Defence Workshops',
              'Personal One-to-One Training',
              'Certification Programs',
              'Traditional Varma Treatment Sessions',
            ],
          },
          {
            id: 'who-can-join',
            title: 'Who Can Join?',
            items: [
              'childrens(8+ years)',
              'School Students',
              'College Students',
              'Women',
              'Working Professionals',
              'Fitness Enthusiasts',
              'Martial Arts Learners',
              'Senior Adults (fitness assessment)',
            ],
          },
          {
            id: 'benefits',
            title: 'Benefits of Training',
            items: [
              'Self-Defence Skills',
              'Improved Fitness',
              'Better Flexibility',
              'Faster Reflexes',
              'Increased Confidence',
              'Better Focus',
              'Mental Discipline',
              'Stress Management',
              'Leadership Skills',
              'Healthy Lifestyle',
            ],
          },
        ],
      },
      courses: {
        title: clean('home.courses.title', 'Featured Courses'),
        subtitle: clean(
          'home.courses.subtitle',
          'Online Recorded Courses • Offline Branch Training — explore our self-paced & guided programs.'
        ),
        viewAllLabel: clean('home.courses.cta', 'View all courses'),
      },
      wellness: {
        title: clean('home.wellness.title', 'Varma Treatment & Traditional Wellness'),
        description: clean(
          'home.wellness.description',
          'Varmakalai treatment is a traditional Tamil healing system that works by stimulating vital energy points (Varma Points) in the human body through controlled pressure and therapeutic touch. It is part of the ancient Siddha tradition associated with sages like Agathiyar — offering natural, drug-free therapy that improves energy circulation and provides fast pain relief without harmful side effects.',
          true
        ),
        ctaLabel: 'Enquire for Varma Treatment',
        ctaHref: '/contact?type=treatment#enquiry-form',
        disclaimer: clean(
          'home.wellness.disclaimer',
          'Disclaimer: Varma treatment sessions are intended to support general well-being and are not a substitute for professional medical diagnosis or emergency care. Treatment outcomes vary based on individual assessment and condition.',
          true
        ),
        cards: [
          {
            id: 'pain-management',
            title: 'Pain Management',
            items: [
              'Neck Pain',
              'Shoulder Pain',
              'Upper & Lower Back Pain',
              'Knee & Joint Pain',
              'Muscle Tightness',
              'Sports-related Discomfort',
            ],
          },
          {
            id: 'mobility-recovery',
            title: 'Mobility & Recovery',
            items: [
              'Muscle Relaxation',
              'Joint Mobility Improvement',
              'Posture Assessment',
              'Movement Restoration',
              'Flexibility Enhancement',
              'Rehabilitation Support',
            ],
          },
          {
            id: 'wellness-care',
            title: 'Wellness Care',
            items: [
              'Stress Relief',
              'Relaxation Therapy',
              'Fatigue Management',
              'Sleep Wellness Support',
              'Body Balance Therapy',
            ],
          },
          {
            id: 'traditional-varma-care',
            title: 'Traditional Varma Care',
            items: [
              'Traditional Varma Assessment',
              'Manual Varma Techniques',
              'Traditional Therapeutic Methods',
              'Preventive Wellness Guidance',
              'Lifestyle Recommendations',
            ],
          },
        ],
      },
      whyChoose: {
        title: clean('home.why.title', 'Why Choose JADMAA?'),
        description: clean(
          'home.why.description',
          'We bridge ancient Tamil martial traditions with modern structured pedagogy, ensuring safe, effective, and transformative training for all age groups.',
          true
        ),
        ctaLabel: clean('home.why.cta', 'Learn More'),
        boxTitle: clean('home.why.box.title', 'Why Students Choose JADMAA'),
        points: [
          clean('home.why.point1', 'Authentic Gurukulam Varma Training preserved free from commercial dilution.'),
          clean('home.why.point2', 'Experienced Instructors under qualified Aasan guidance.'),
          clean('home.why.point3', 'Dedicated branch centers in Thanjavur, Kumbakonam, and Ariyalur.'),
          clean('home.why.point4', 'Systematic level progression & recognized academy certifications.'),
        ],
      },
      branches: {
        eyebrow: clean('home.branches.eyebrow', 'BRANCH LOCATIONS'),
        title: clean('home.branches.title', 'Our Training Centers'),
        subtitle: clean(
          'home.branches.subtitle',
          'Visit our academies across Tamil Nadu for in-person training.',
          true
        ),
      },
      testimonials: {
        eyebrow: clean('home.testimonials.eyebrow', 'STUDENT REVIEWS'),
        title: clean('home.testimonials.title', 'What Our Students Say'),
      },
    },
    about: {
      eyebrow: clean('about.eyebrow', 'Tradition & Lineage'),
      title: clean('about.title', 'About JADMAA Varmakalai'),
      tagline: clean('about.tagline', 'Preserving Tradition. Empowering Generations.'),
      introParagraphs: [
        clean(
          'about.intro.p1',
          'JADMAA Varmakalai is dedicated to preserving and promoting the ancient Tamil martial art of Varmakalai (also spelled Varma Kalai or Varmakkalai) through structured, professional, and practical training. Our mission is to empower people of all ages with self-defence skills, physical fitness, discipline, confidence, and mental strength while preserving the rich cultural heritage passed down through generations.',
          true
        ),
        clean(
          'about.intro.p2',
          'Our training programs are carefully designed for children, teenagers, women, and adults, combining traditional Varmakalai techniques with modern teaching methods in a safe and supportive learning environment. Every student receives step-by-step guidance from experienced instructors.',
          true
        ),
        clean(
          'about.intro.p3',
          'At JADMAA, we believe martial arts are more than combat techniques — they are a way of building character, improving focus, enhancing physical health, and developing leadership qualities.',
          true
        ),
      ],
      founder: {
        heading: clean('about.founder.heading', 'Meet Our Founder'),
        photoCaption: 'Varma Aasan Bojagarajan with his master, தலைமை ஆசான் ஆர். ராஜேந்திரன் of Madurai',
        roleLabel: 'Founder & Chief Instructor',
        name: 'Varma Aasan Bojagarajan',
        bio: 'JADMAA Varmakalai was founded by Varma Aasan Bojagarajan, a Varmakalai practitioner with over 15 years of experience in the art. He was trained in traditional Varmakalai under his master, தலைமை ஆசான் ஆர். ராஜேந்திரன் of Madurai, and carries that lineage forward today — personally training students and instructors across our Thanjavur, Kumbakonam, and Ariyalur branches.',
      },
      whyChooseHeading: 'Why Choose JADMAA Varmakalai?',
      whyChooseItems: [
        'Authentic Traditional Varmakalai Training',
        'Structured Beginner, Intermediate & Advanced Programs',
        "Women's Self-Defence Training",
        "Children's Martial Arts Development Programs",
        'Physical Fitness & Weight Management Training',
        'Experienced & Dedicated Instructors',
        'Safe, Friendly & Disciplined Learning Environment',
        'Focus on Confidence, Discipline & Mental Strength',
        'Weekend Training Programs for Working Professionals & Students',
      ],
      visionTitle: 'Our Vision',
      visionText:
        "To become one of India's most trusted Varmakalai schools by preserving this ancient martial tradition and making it accessible to future generations through quality education and disciplined training.",
      missionTitle: 'Our Mission',
      missionText:
        'To inspire individuals to live healthier, stronger, and more confident lives by providing authentic Varmakalai education that develops physical fitness, self-defence ability, mental focus, discipline, and respect while protecting the cultural heritage of Tamil martial arts and traditional Varma treatment practices.',
      holisticTitle: 'Your best choice for martial arts training',
      holisticText:
        'Based on this strong traditional foundation, JADMAA Varmakalai Academy was established. Our training system goes beyond self-defense. It is designed as a holistic program that develops: Body-mind coordination, Discipline, Confidence, Energy control, Character development.',
      curriculumTitle: 'Learn from the best martial arts instructors around',
      curriculumIntro: 'Students are taught structured levels including:',
      curriculumLevels: [
        'Varma strikes',
        'Varma release techniques',
        'Gripping methods',
        'Defensive applications',
        'Physical conditioning',
      ],
      curriculumOutro:
        'Each student progresses from beginner to advanced stages, with opportunities to become professional instructors based on skill and discipline.',
      sacredScience: {
        eyebrow: 'The Sacred Science of Varma',
        quote: '“வர்மமென்ற தலங்களெல்லாம் வாசித் தானம்.”',
        description:
          'Varma represents the vital points where Vaasi (Life Force / Pranan) resides. At JADMAA Varmakalai Academy, we teach students to understand the movement of life energy, the power of breath control, the subtle science of touch, and the responsibility behind mastery.',
        expressionsLabel: 'Traditional Expressions of Life Energy:',
        expressionsList: 'Vanmam • Uyir • Jeevan • Vaasi • Praanan • Saram • Yogam • Vaayu • Puravi • Kaalam',
      },
      lineage: {
        eyebrow: 'Our Lineage & Training Philosophy',
        description:
          'Varmakalai is traditionally attributed to Agastya Siddhar of the Podhigai Hills, expanded by enlightened Siddhars including Bogar, Pulipaani, and Theraiyar.',
      },
      traditions: [
        {
          title: 'Thekkan Varisai (Southern Tradition)',
          description:
            'Emphasizes precision through single-hand striking techniques and controlled single-leg movements, focusing on balance, timing, and strategic subtlety. It refines awareness and mastery over vital points with calculated control and disciplined execution.',
        },
        {
          title: 'Vadakkan Varisai (Northern Tradition)',
          description:
            'Develops dynamic dual-hand striking systems and powerful dual-leg combat techniques, highlighting strength, coordination, and decisive warrior execution through structured progression and deep anatomical understanding.',
        },
      ],
      ctaText:
        'JADMAA Varmakalai welcomes everyone — from beginners taking their first step into martial arts to dedicated practitioners seeking advanced Varmakalai knowledge. Join us and become part of a community committed to preserving tradition while building strength for the future.',
      ctaButtonLabel: 'Join Now',
    },
    courses: {
      eyebrow: clean('courses.hero.eyebrow', 'Structured Curriculum'),
      title: clean('courses.hero.title', 'Varmakalai Training Programs'),
      subtitle: clean(
        'courses.hero.subtitle',
        'From foundational stances to master-level Siddha vital point sciences — select your learning pathway below.',
        true
      ),
      emptyTitle: clean('courses.empty.title', 'No courses match your criteria'),
      emptyDescription: clean(
        'courses.empty.description',
        'Try adjusting your format toggle, category tabs, or search keyword.'
      ),
      onlineSectionEyebrow: 'Recorded Video Learning',
      onlineSectionTitle: 'Recorded Online Courses',
      onlineSectionDescription:
        'Learn self-paced with recorded video lessons, progress tracking, and verifiable digital certification. Accessible through our online student learning portal.',
      branchSectionEyebrow: 'Academy Branch Training',
      branchSectionTitle: 'In-Person Branch Training',
      branchSectionDescription:
        'Hands-on traditional martial arts instruction under certified Aasans. Regular batches conducted at our branches in Thanjavur, Kumbakonam, and Ariyalur.',
    },
    blog: {
      eyebrow: 'Knowledge & Insights',
      title: 'JADMAA Blog',
      subtitle:
        'Insights on traditional martial arts training, self-defence, and holistic Varma wellness — from the JADMAA team.',
      emptyTitle: 'No articles yet',
      emptyDescription: 'Check back soon for new insights and stories.',
    },
    shop: {
      eyebrow: 'Authentic Store & Gear',
      titlePrefix: 'Dojo Gear & ',
      titleHighlight: 'Martial Arts Equipment',
      subtitle:
        'Equip your journey with authentic uniforms, sparring protection, master belts, and training equipment for practitioners.',
    },
    contact: {
      branches: mockBranches,
    },
    };
  }, [settings]);

  return (
    <SiteContentContext.Provider value={{ content }}>
      {children}
    </SiteContentContext.Provider>
  );
};

export const useSiteContent = (): SiteContentContextValue => {
  const ctx = useContext(SiteContentContext);
  if (!ctx) {
    throw new Error('useSiteContent must be used within a SiteContentProvider');
  }
  return ctx;
};

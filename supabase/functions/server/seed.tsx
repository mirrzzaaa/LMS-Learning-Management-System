// This file can be used to seed initial data
// Run manually via API call to /make-server-21787a85/seed

import * as kv from "./kv_store.tsx";
import { createClient } from "npm:@supabase/supabase-js@2";

export async function seedDatabase() {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  );

  // Create default roles
  const roles = [
    { id: 'role-1', role_id: 1, role_name: 'student' },
    { id: 'role-2', role_id: 2, role_name: 'mentor' },
    { id: 'role-3', role_id: 3, role_name: 'admin' },
  ];

  for (const role of roles) {
    await kv.set(`role:${role.id}`, role);
  }

  // Create default categories
  const categories = [
    { 
      id: 'cat-ml', 
      cat_id: 1,
      cat_name: 'Machine Learning', 
      description: 'Learn the fundamentals of machine learning',
      created_at: new Date().toISOString()
    },
    { 
      id: 'cat-dl', 
      cat_id: 2,
      cat_name: 'Deep Learning', 
      description: 'Master neural networks and deep learning',
      created_at: new Date().toISOString()
    },
    { 
      id: 'cat-nlp', 
      cat_id: 3,
      cat_name: 'Natural Language Processing', 
      description: 'Process and understand human language',
      created_at: new Date().toISOString()
    },
    { 
      id: 'cat-cv', 
      cat_id: 4,
      cat_name: 'Computer Vision', 
      description: 'Build systems that can see and understand images',
      created_at: new Date().toISOString()
    },
    { 
      id: 'cat-ai', 
      cat_id: 5,
      cat_name: 'AI Fundamentals', 
      description: 'Introduction to artificial intelligence concepts',
      created_at: new Date().toISOString()
    },
    { 
      id: 'cat-data', 
      cat_id: 6,
      cat_name: 'Data Science', 
      description: 'Analyze and visualize data effectively',
      created_at: new Date().toISOString()
    },
  ];

  for (const category of categories) {
    await kv.set(`category:${category.id}`, category);
  }

  // Create demo mentor user
  const mentorEmail = 'mentor@nortisai.academy';
  const mentorPassword = 'mentor123';
  
  try {
    // Check if mentor already exists
    const { data: existingMentor } = await supabase.auth.admin.listUsers();
    const mentorExists = existingMentor?.users?.some(u => u.email === mentorEmail);

    let mentorId: string;

    if (!mentorExists) {
      const { data: mentorData, error: mentorError } = await supabase.auth.admin.createUser({
        email: mentorEmail,
        password: mentorPassword,
        user_metadata: { 
          name: 'Expert Mentor',
          role: 'mentor',
          membership_status: 'premium'
        },
        email_confirm: true
      });

      if (mentorError) {
        console.error('Error creating mentor:', mentorError);
      } else if (mentorData.user) {
        mentorId = mentorData.user.id;
        await kv.set(`user:${mentorId}`, {
          id: mentorId,
          email: mentorEmail,
          name: 'Expert Mentor',
          role: 'mentor',
          role_id: 2,
          membership_status: 'premium',
          created_at: new Date().toISOString()
        });
      }
    } else {
      const mentor = existingMentor?.users?.find(u => u.email === mentorEmail);
      mentorId = mentor?.id || crypto.randomUUID();
    }

    // Create sample courses
    const courses = [
      {
        id: crypto.randomUUID(),
        mentor_id: mentorId!,
        created_by: mentorId!,
        cat_id: 'cat-ml',
        category_id: 'cat-ml',
        title: 'Introduction to Machine Learning',
        description: 'Learn the basics of machine learning including supervised and unsupervised learning, regression, classification, and model evaluation.',
        price: 0,
        is_free: true,
        is_premium: false,
        image_url: 'https://images.unsplash.com/photo-1659079631665-eb95370fb173?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtYWNoaW5lJTIwbGVhcm5pbmclMjBwcm9ncmFtbWluZyUyMGNvZGV8ZW58MXx8fHwxNzcxODEyMjAyfDA&ixlib=rb-4.1.0&q=80&w=1080',
        approval_status: 'approved',
        created_at: new Date().toISOString()
      },
      {
        id: crypto.randomUUID(),
        mentor_id: mentorId!,
        created_by: mentorId!,
        cat_id: 'cat-dl',
        category_id: 'cat-dl',
        title: 'Deep Learning Fundamentals',
        description: 'Master neural networks, CNNs, RNNs, and modern deep learning architectures. Build real-world AI applications.',
        price: 99.99,
        is_free: false,
        is_premium: true,
        image_url: 'https://images.unsplash.com/photo-1762329352849-f4d0c9e7696a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxvbmxpbmUlMjBlZHVjYXRpb24lMjBkaWdpdGFsJTIwbGVhcm5pbmd8ZW58MXx8fHwxNzcxNzI4NTg2fDA&ixlib=rb-4.1.0&q=80&w=1080',
        approval_status: 'approved',
        created_at: new Date().toISOString()
      },
      {
        id: crypto.randomUUID(),
        mentor_id: mentorId!,
        created_by: mentorId!,
        cat_id: 'cat-nlp',
        category_id: 'cat-nlp',
        title: 'Natural Language Processing',
        description: 'Build NLP applications including text classification, sentiment analysis, chatbots, and language models.',
        price: 149.99,
        is_free: false,
        is_premium: true,
        image_url: 'https://images.unsplash.com/photo-1758270704534-fd9715bffc0e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdHVkZW50JTIwc3R1ZHlpbmclMjBjb21wdXRlciUyMHNjaWVuY2V8ZW58MXx8fHwxNzcxNzYxNzk1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        approval_status: 'approved',
        created_at: new Date().toISOString()
      },
      {
        id: crypto.randomUUID(),
        mentor_id: mentorId!,
        created_by: mentorId!,
        cat_id: 'cat-cv',
        category_id: 'cat-cv',
        title: 'Computer Vision Mastery',
        description: 'Learn image processing, object detection, facial recognition, and advanced computer vision techniques.',
        price: 129.99,
        is_free: false,
        is_premium: true,
        image_url: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb21wdXRlciUyMHZpc2lvbiUyMGFpfGVufDF8fHx8MTc3MTgxMjIwM3ww&ixlib=rb-4.1.0&q=80&w=1080',
        approval_status: 'approved',
        created_at: new Date().toISOString()
      },
      {
        id: crypto.randomUUID(),
        mentor_id: mentorId!,
        created_by: mentorId!,
        cat_id: 'cat-ai',
        category_id: 'cat-ai',
        title: 'AI for Everyone',
        description: 'A beginner-friendly introduction to AI concepts, applications, and ethical considerations.',
        price: 0,
        is_free: true,
        is_premium: false,
        image_url: 'https://images.unsplash.com/photo-1677756119517-756a188d2d94?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhcnRpZmljaWFsJTIwaW50ZWxsaWdlbmNlfGVufDF8fHx8MTc3MTgxMjIwNHww&ixlib=rb-4.1.0&q=80&w=1080',
        approval_status: 'approved',
        created_at: new Date().toISOString()
      },
      {
        id: crypto.randomUUID(),
        mentor_id: mentorId!,
        created_by: mentorId!,
        cat_id: 'cat-data',
        category_id: 'cat-data',
        title: 'Data Science with Python',
        description: 'Master data analysis, visualization, and machine learning with Python, pandas, and scikit-learn.',
        price: 89.99,
        is_free: false,
        is_premium: true,
        image_url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkYXRhJTIwc2NpZW5jZXxlbnwxfHx8fDE3NzE4MTIyMDV8MA&ixlib=rb-4.1.0&q=80&w=1080',
        approval_status: 'approved',
        created_at: new Date().toISOString()
      },
    ];

    for (const course of courses) {
      await kv.set(`course:${course.id}`, course);
      
      // Create sample modules for each course
      const modules = [
        {
          id: crypto.randomUUID(),
          sub_id: 1,
          course_id: course.id,
          sub_title: 'Introduction',
          order_index: 1,
          created_at: new Date().toISOString()
        },
        {
          id: crypto.randomUUID(),
          sub_id: 2,
          course_id: course.id,
          sub_title: 'Core Concepts',
          order_index: 2,
          created_at: new Date().toISOString()
        },
        {
          id: crypto.randomUUID(),
          sub_id: 3,
          course_id: course.id,
          sub_title: 'Practical Applications',
          order_index: 3,
          created_at: new Date().toISOString()
        },
      ];

      for (const module of modules) {
        await kv.set(`module:${course.id}:${module.id}`, module);

        // Create sample lessons for each module
        const lessons = [
          {
            id: crypto.randomUUID(),
            lesson_id: 1,
            sub_id: module.id,
            title: `${module.sub_title} - Part 1`,
            content_type: 'video',
            content_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            content_text: `Welcome to ${module.sub_title}. In this lesson, you will learn the fundamental concepts.`,
            order_index: 1,
            created_at: new Date().toISOString()
          },
          {
            id: crypto.randomUUID(),
            lesson_id: 2,
            sub_id: module.id,
            title: `${module.sub_title} - Part 2`,
            content_type: 'text',
            content_url: '',
            content_text: `This is a detailed text lesson about ${module.sub_title}. You will dive deeper into the concepts and practice what you've learned.`,
            order_index: 2,
            created_at: new Date().toISOString()
          },
        ];

        for (const lesson of lessons) {
          await kv.set(`lesson:${module.id}:${lesson.id}`, lesson);
        }
      }

      // Create sample assessment questions
      const assessment = {
        id: crypto.randomUUID(),
        assessment_id: 1,
        course_id: course.id,
        sub_id: null,
        title: 'Final Assessment',
        instructions: 'Complete all questions to earn your certificate.',
        category: 'quiz',
        type: 'multiple_choice',
        min_score: 70,
        created_at: new Date().toISOString()
      };

      await kv.set(`assessment:${course.id}:${assessment.id}`, assessment);

      // Create sample questions
      const questions = [
        {
          id: crypto.randomUUID(),
          ques_id: 1,
          assessment_id: assessment.id,
          question_text: 'What is the main goal of machine learning?',
          opt_a: 'To replace human intelligence',
          opt_b: 'To enable computers to learn from data',
          opt_c: 'To create robots',
          opt_d: 'To build websites',
          correct_answer: 'B',
          created_at: new Date().toISOString()
        },
        {
          id: crypto.randomUUID(),
          ques_id: 2,
          assessment_id: assessment.id,
          question_text: 'Which of the following is a supervised learning algorithm?',
          opt_a: 'K-means clustering',
          opt_b: 'Linear regression',
          opt_c: 'PCA',
          opt_d: 'Autoencoders',
          correct_answer: 'B',
          created_at: new Date().toISOString()
        },
      ];

      for (const question of questions) {
        await kv.set(`question:${course.id}:${question.id}`, question);
      }
    }

    console.log('Courses created:', courses.length);

  } catch (error) {
    console.error('Error seeding courses:', error);
  }

  return { 
    message: 'Database seeded successfully', 
    roles: roles.length,
    categories: categories.length,
    note: 'Demo mentor account created: mentor@nortisai.academy / mentor123'
  };
}

/*
 * MathStars — Scalable Curriculum Content
 * ------------------------------------------------------------------
 * New lessons / topics / subjects are added by appending objects to
 * CURRICULUM.lessons. No application code changes required.
 *
 * Question schema:
 * {
 *   id:         unique string
 *   type:       'count' | 'add' | 'bond'
 *   instruction: text shown & spoken to the child
 *   groups:     [{ emoji, n }]  (1 group for count/bond, 2 for add)
 *   total:      for 'bond' questions the total shown (e.g. 10)
 *   options:    [numbers] (must contain answer; shuffled at render)
 *   answer:     number
 *   hints:      [progressive hint strings]
 *   skill:      tag used for parent-dashboard analytics
 * }
 */
const CURRICULUM = {
  subject: 'Maths',
  year: 'Year 1',
  topic: 'Addition',
  lessons: [
    {
      id: 'count-to-10',
      title: "Let's Count!",
      icon: '🔢',
      intro: 'Count how many you see and tap the right number!',
      questions: [
        {
          id: 'c1', type: 'count', skill: 'counting',
          instruction: 'How many apples do you see?',
          groups: [{ emoji: '🍎', n: 3 }],
          options: [2, 3, 4], answer: 3,
          hints: ['Touch each apple as you count.', 'Say the numbers out loud: one, two, three...']
        },
        {
          id: 'c2', type: 'count', skill: 'counting',
          instruction: 'How many stars are there?',
          groups: [{ emoji: '⭐', n: 5 }],
          options: [4, 5, 6], answer: 5,
          hints: ['Point to each star, one at a time.', 'Count slowly: one, two, three, four, five!']
        },
        {
          id: 'c3', type: 'count', skill: 'counting',
          instruction: 'How many bananas?',
          groups: [{ emoji: '🍌', n: 2 }],
          options: [1, 2, 3], answer: 2,
          hints: ['Count them with your finger.', 'One banana, two bananas!']
        },
        {
          id: 'c4', type: 'count', skill: 'counting',
          instruction: 'How many oranges do you see?',
          groups: [{ emoji: '🍊', n: 4 }],
          options: [3, 4, 5], answer: 4,
          hints: ['Touch and count each orange.', 'One, two, three, four!']
        },
        {
          id: 'c5', type: 'count', skill: 'counting',
          instruction: 'How many balloons?',
          groups: [{ emoji: '🎈', n: 6 }],
          options: [5, 6, 7], answer: 6,
          hints: ['Count each balloon slowly.', 'One, two, three, four, five, six!']
        }
      ]
    },
    {
      id: 'add-to-5',
      title: 'Adding to 5',
      icon: '➕',
      intro: 'Add two groups together and count them all!',
      questions: [
        {
          id: 'a1', type: 'add', skill: 'add-to-5',
          instruction: 'What is 1 add 2?',
          groups: [{ emoji: '🍎', n: 1 }, { emoji: '🍎', n: 2 }],
          options: [2, 3, 4], answer: 3,
          hints: ['Count the first group, then keep counting.', 'Put the groups together and count them all.']
        },
        {
          id: 'a2', type: 'add', skill: 'add-to-5',
          instruction: 'What is 2 add 2?',
          groups: [{ emoji: '⭐', n: 2 }, { emoji: '⭐', n: 2 }],
          options: [3, 4, 5], answer: 4,
          hints: ['Start with the first group, then count on.', 'Two and two more makes...']
        },
        {
          id: 'a3', type: 'add', skill: 'add-to-5',
          instruction: 'What is 3 add 1?',
          groups: [{ emoji: '🍊', n: 3 }, { emoji: '🍊', n: 1 }],
          options: [3, 4, 5], answer: 4,
          hints: ['Count everything in both groups.', 'Three oranges and one more!']
        },
        {
          id: 'a4', type: 'add', skill: 'add-to-5',
          instruction: 'What is 2 add 3?',
          groups: [{ emoji: '🍌', n: 2 }, { emoji: '🍌', n: 3 }],
          options: [4, 5, 6], answer: 5,
          hints: ['Count all the bananas together.', 'Two, then three more!']
        },
        {
          id: 'a5', type: 'add', skill: 'add-to-5',
          instruction: 'What is 4 add 1?',
          groups: [{ emoji: '🐶', n: 4 }, { emoji: '🐶', n: 1 }],
          options: [4, 5, 6], answer: 5,
          hints: ['Count every single dog.', 'Four dogs and one more makes...']
        }
      ]
    },
    {
      id: 'add-to-10',
      title: 'Adding to 10',
      icon: '🌟',
      intro: 'Bigger numbers! Count on to find the answer.',
      questions: [
        {
          id: 'b1', type: 'add', skill: 'add-to-10',
          instruction: 'What is 3 add 4?',
          groups: [{ emoji: '🍎', n: 3 }, { emoji: '🍎', n: 4 }],
          options: [6, 7, 8], answer: 7,
          hints: ['Start at 3, then count 4 more on your fingers.', 'Three, four, five, six, seven!']
        },
        {
          id: 'b2', type: 'add', skill: 'add-to-10',
          instruction: 'What is 5 add 2?',
          groups: [{ emoji: '⭐', n: 5 }, { emoji: '⭐', n: 2 }],
          options: [6, 7, 8], answer: 7,
          hints: ['Start with the big number: 5. Then count 2 more.', 'Five, six, seven!']
        },
        {
          id: 'b3', type: 'add', skill: 'add-to-10',
          instruction: 'What is 6 add 3?',
          groups: [{ emoji: '🎈', n: 6 }, { emoji: '🎈', n: 3 }],
          options: [8, 9, 10], answer: 9,
          hints: ['Count on from 6.', 'Six, seven, eight, nine!']
        },
        {
          id: 'b4', type: 'add', skill: 'add-to-10',
          instruction: 'What is 4 add 4?',
          groups: [{ emoji: '🍊', n: 4 }, { emoji: '🍊', n: 4 }],
          options: [7, 8, 9], answer: 8,
          hints: ['Count on from 4, or double it!', 'Four, five, six, seven, eight!']
        },
        {
          id: 'b5', type: 'add', skill: 'add-to-10',
          instruction: 'What is 5 add 5?',
          groups: [{ emoji: '🐶', n: 5 }, { emoji: '🐶', n: 5 }],
          options: [9, 10, 8], answer: 10,
          hints: ['Use all your fingers on both hands!', 'Five and five makes ten!']
        }
      ]
    },
    {
      id: 'bonds-to-10',
      title: 'Make 10!',
      icon: '🔗',
      intro: 'Can you find the missing number to make 10?',
      questions: [
        {
          id: 'd1', type: 'bond', skill: 'number-bonds', total: 10,
          instruction: '3 and what makes 10?',
          groups: [{ emoji: '🍎', n: 3 }],
          options: [5, 6, 7], answer: 7,
          hints: ['How many more do you need to reach 10?', 'Count on from 3 up to 10.']
        },
        {
          id: 'd2', type: 'bond', skill: 'number-bonds', total: 10,
          instruction: '5 and what makes 10?',
          groups: [{ emoji: '⭐', n: 5 }],
          options: [4, 5, 6], answer: 5,
          hints: ['Start at 5 and count up to 10.', 'Five, six, seven, eight, nine, ten — how many did you count?']
        },
        {
          id: 'd3', type: 'bond', skill: 'number-bonds', total: 10,
          instruction: '2 and what makes 10?',
          groups: [{ emoji: '🎈', n: 2 }],
          options: [7, 8, 9], answer: 8,
          hints: ['Count on from 2 to 10.', 'Two yellow boxes, then how many more to ten?']
        },
        {
          id: 'd4', type: 'bond', skill: 'number-bonds', total: 10,
          instruction: '4 and what makes 10?',
          groups: [{ emoji: '🍊', n: 4 }],
          options: [5, 6, 7], answer: 6,
          hints: ['How many more oranges to make 10?', 'Count on from 4 up to 10.']
        },
        {
          id: 'd5', type: 'bond', skill: 'number-bonds', total: 10,
          instruction: '6 and what makes 10?',
          groups: [{ emoji: '🐶', n: 6 }],
          options: [3, 4, 5], answer: 4,
          hints: ['How many more dogs to reach 10?', 'Count on from 6 to 10.']
        }
      ]
    }
  ]
};
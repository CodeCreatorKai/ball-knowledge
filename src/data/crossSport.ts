/** Cross-Sport Challenge question bank. Multiple choice, facts checked December 2026. */

export type QuizCategory = 'football' | 'basketball' | 'nfl' | 'tennis' | 'general'

export interface QuizQuestion {
  id: string
  category: QuizCategory
  question: string
  options: string[]
  answer: string
}

export const QUIZ_CATEGORIES: { id: QuizCategory; label: string; icon: string }[] = [
  { id: 'football', label: 'Football', icon: '⚽' },
  { id: 'basketball', label: 'Basketball', icon: '🏀' },
  { id: 'nfl', label: 'American Football', icon: '🏈' },
  { id: 'tennis', label: 'Tennis', icon: '🎾' },
  { id: 'general', label: 'Random sports', icon: '🎲' },
]

export const QUIZ: QuizQuestion[] = [
  { id: 'q-fb-1', category: 'football', question: "Which country has won the most men's World Cups?", options: ['Germany', 'Brazil', 'Italy', 'Argentina'], answer: 'Brazil' },
  { id: 'q-fb-2', category: 'football', question: 'Who won the Golden Ball at the 2022 World Cup?', options: ['Kylian Mbappé', 'Lionel Messi', 'Luka Modrić', 'Julián Álvarez'], answer: 'Lionel Messi' },
  { id: 'q-fb-3', category: 'football', question: 'Which club has won the most European Cups / Champions Leagues?', options: ['AC Milan', 'Bayern Munich', 'Real Madrid', 'Liverpool'], answer: 'Real Madrid' },
  { id: 'q-fb-4', category: 'football', question: "Which team went unbeaten through the 2003–04 Premier League season?", options: ['Chelsea', 'Man United', 'Arsenal', 'Liverpool'], answer: 'Arsenal' },
  { id: 'q-bb-1', category: 'basketball', question: 'Who has won the most NBA championships as a player?', options: ['Michael Jordan', 'Bill Russell', 'Robert Horry', 'Kareem Abdul-Jabbar'], answer: 'Bill Russell' },
  { id: 'q-bb-2', category: 'basketball', question: "Who is the NBA's all-time leading scorer?", options: ['Kareem Abdul-Jabbar', 'Karl Malone', 'LeBron James', 'Kobe Bryant'], answer: 'LeBron James' },
  { id: 'q-bb-3', category: 'basketball', question: 'Michael Jordan won all six of his titles with which team?', options: ['Chicago Bulls', 'Washington Wizards', 'LA Lakers', 'Boston Celtics'], answer: 'Chicago Bulls' },
  { id: 'q-bb-4', category: 'basketball', question: 'How many points did Wilt Chamberlain score in his record single game?', options: ['81', '92', '100', '73'], answer: '100' },
  { id: 'q-nfl-1', category: 'nfl', question: 'Which player has won the most Super Bowls?', options: ['Joe Montana', 'Tom Brady', 'Patrick Mahomes', 'Jerry Rice'], answer: 'Tom Brady' },
  { id: 'q-nfl-2', category: 'nfl', question: 'How many points is a touchdown worth (before the extra point)?', options: ['3', '6', '7', '8'], answer: '6' },
  { id: 'q-nfl-3', category: 'nfl', question: 'How many players does each team have on the field at once?', options: ['9', '10', '11', '12'], answer: '11' },
  { id: 'q-nfl-4', category: 'nfl', question: "What is the NFL's championship game called?", options: ['World Series', 'Super Bowl', 'Stanley Cup', 'Grey Cup'], answer: 'Super Bowl' },
  { id: 'q-ten-1', category: 'tennis', question: 'Which Grand Slam is played on clay?', options: ['Wimbledon', 'US Open', 'French Open', 'Australian Open'], answer: 'French Open' },
  { id: 'q-ten-2', category: 'tennis', question: 'How many French Open titles did Rafael Nadal win?', options: ['10', '12', '14', '16'], answer: '14' },
  { id: 'q-ten-3', category: 'tennis', question: 'Wimbledon is played on which surface?', options: ['Clay', 'Grass', 'Hard court', 'Carpet'], answer: 'Grass' },
  { id: 'q-ten-4', category: 'tennis', question: 'How many Grand Slam singles titles did Serena Williams win?', options: ['19', '21', '23', '25'], answer: '23' },
  { id: 'q-gen-1', category: 'general', question: 'How many rings are on the Olympic flag?', options: ['4', '5', '6', '7'], answer: '5' },
  { id: 'q-gen-2', category: 'general', question: 'Which city hosted the 2024 Summer Olympics?', options: ['Tokyo', 'Los Angeles', 'Paris', 'London'], answer: 'Paris' },
  { id: 'q-gen-3', category: 'general', question: 'How long is a marathon?', options: ['26.2 km', '40 km', '42.195 km', '50 km'], answer: '42.195 km' },
  { id: 'q-gen-4', category: 'general', question: 'In which sport would you score a "birdie"?', options: ['Golf', 'Badminton', 'Cricket', 'Bowling'], answer: 'Golf' },
]

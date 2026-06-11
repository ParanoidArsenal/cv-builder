import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { CvTemplate } from './CvTemplate';
import { blankCvData } from '@cv/types';

afterEach(cleanup);

it('renders name, headline, section labels (EN)', () => {
  const data = blankCvData();
  data.profile.name = 'Arsenii Baskakov'; data.profile.headline = 'Senior Frontend Engineer';
  data.experience.push({ title:'Dev', organization:'JustAI', location:'SPb', startDate:'2021', endDate:'Present', bullets:['Built things'] });
  render(<CvTemplate language="en" data={data} photoUrl={null} />);
  expect(screen.getByText('Arsenii Baskakov')).toBeTruthy();
  expect(screen.getByText('Experience')).toBeTruthy();
  expect(screen.getByText('Built things')).toBeTruthy();
});

it('renders sections per a custom layout (region + hidden)', () => {
  const data = blankCvData();
  data.profile.name = 'A'; data.experience.push({ title:'Dev', organization:'X', location:'', startDate:'', endDate:'', bullets:['B'] });
  data.skills.push('TS');
  (data as any).layout = { main:['experience'], side:['skills'], hidden:['summary','education','photo','contact','languages'] };
  render(<CvTemplate language="en" data={data} photoUrl={null} />);
  expect(screen.getByText('Dev')).toBeTruthy();       // experience present
  expect(screen.getByText('TS')).toBeTruthy();         // skills present
  expect(screen.queryByText('Education')).toBeNull();  // education heading hidden
});

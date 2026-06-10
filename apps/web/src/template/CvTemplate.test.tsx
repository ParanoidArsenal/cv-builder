import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { CvTemplate } from './CvTemplate';
import { blankCvData } from '@cv/types';

it('renders name, headline, section labels (EN)', () => {
  const data = blankCvData();
  data.profile.name = 'Arsenii Baskakov'; data.profile.headline = 'Senior Frontend Engineer';
  data.experience.push({ title:'Dev', organization:'JustAI', location:'SPb', startDate:'2021', endDate:'Present', bullets:['Built things'] });
  render(<CvTemplate language="en" data={data} photoUrl={null} />);
  expect(screen.getByText('Arsenii Baskakov')).toBeTruthy();
  expect(screen.getByText('Experience')).toBeTruthy();
  expect(screen.getByText('Built things')).toBeTruthy();
});

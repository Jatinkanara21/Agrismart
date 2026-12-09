import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('AgriSmart Frontend', () => {
  it('renders the AgriSmart landing page with core features', () => {
    render(<App />);
    expect(screen.getByText('AgriSmart')).toBeInTheDocument();
    expect(screen.getByText(/Data-Driven Decisions for Every Acre You Farm/i)).toBeInTheDocument();
    expect(screen.getByText('ML Crop Recommendation')).toBeInTheDocument();
    expect(screen.getByText(/Yield Prediction/i)).toBeInTheDocument();
    expect(screen.getByText('Live Open-Meteo Weather')).toBeInTheDocument();
    expect(screen.getByText('Mandi Intelligence & Price AI')).toBeInTheDocument();
  });
});

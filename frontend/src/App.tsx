import React from 'react';
import './App.css';
import Dashboard from './components/Dashboard';
import Header from './components/Header';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  return (
    <div className="App">
      <Header />
      <div className="container">
        <ErrorBoundary>
          <Dashboard />
        </ErrorBoundary>
      </div>
    </div>
  );
}

export default App;
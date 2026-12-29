import React, { useState } from 'react';
import { CATEGORIES, PRIORITIES, SLA_LABELS } from '../constants/incidents.js';

export default function CreateIncidentView({ busy, onSubmit, onCancel }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Software');
  const [priority, setPriority] = useState('Medium');
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidationError('');

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    if (cleanTitle.length < 3) {
      setValidationError('Please enter a short descriptive title (at least 3 characters).');
      return;
    }
    if (cleanDescription.length < 10) {
      setValidationError('Please describe the issue in at least 10 characters so an engineer can investigate.');
      return;
    }

    await onSubmit({
      title: cleanTitle,
      description: cleanDescription,
      category,
      priority,
    });
  };

  return (
    <form className="panel form" onSubmit={handleSubmit} noValidate>
      <h2>Describe the technical issue</h2>
      <p className="muted">
        Provide clear details so an administrator can assign the right support engineer quickly.
      </p>

      {validationError && (
        <div className="banner banner-error" role="alert">
          {validationError}
        </div>
      )}

      <label htmlFor="inc-title">
        <span className="label-row">
          <span>Title</span>
          <span className="char-count">{title.length}/120</span>
        </span>
        <input
          id="inc-title"
          name="title"
          placeholder="e.g. Unable to access internal reporting portal"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required
        />
      </label>

      <label htmlFor="inc-description">
        <span className="label-row">
          <span>Description</span>
          <span className="char-count">{description.length}/4000</span>
        </span>
        <textarea
          id="inc-description"
          name="description"
          placeholder="Include what happened, any error message shown, and when it started."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={4000}
          required
        />
      </label>

      <div className="form-grid-2">
        <label htmlFor="inc-category">
          Category
          <select
            id="inc-category"
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="inc-priority">
          Priority
          <select
            id="inc-priority"
            name="priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            {PRIORITIES.map((item) => (
              <option key={item} value={item}>
                {item} — {SLA_LABELS[item]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" disabled={busy}>
          {busy ? 'Submitting…' : 'Submit incident'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}

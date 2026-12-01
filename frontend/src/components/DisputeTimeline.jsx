import React from 'react';

const formatDateTime = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const DisputeTimeline = ({ dispute, responses = [] }) => {
  if (!dispute) return null;

  const events = [];

  // 1. Creation event
  events.push({
    id: 'created',
    date: dispute.createdAt,
    title: 'Dispute Raised',
    actor: dispute.raisedBy?.name || 'Initiator',
    role: dispute.raisedBy?.role,
    type: 'create',
    content: dispute.description,
    badge: dispute.reason?.replace(/_/g, ' '),
  });

  // 2. Responses
  responses.forEach((resp, idx) => {
    events.push({
      id: `response-${resp._id || idx}`,
      date: resp.createdAt,
      title: 'Response Submitted',
      actor: resp.respondedBy?.name || 'Respondent',
      role: resp.respondedBy?.role,
      type: 'response',
      content: resp.message,
    });
  });

  // 3. Resolution event if resolved
  if (dispute.resolution && dispute.resolution.decision) {
    events.push({
      id: 'resolved',
      date: dispute.resolution.resolvedAt || dispute.updatedAt,
      title: `Dispute Resolved (${dispute.resolution.decision.replace(/_/g, ' ')})`,
      actor: dispute.resolution.resolvedBy?.name || 'Platform Administrator',
      role: 'ADMIN',
      type: 'resolution',
      content: dispute.resolution.note,
      badge: dispute.status,
    });
  }

  // Sort chronologically
  events.sort((a, b) => new Date(a.date) - new Date(b.date));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', paddingLeft: '12px' }}>
      {/* Vertical line indicator */}
      <div
        style={{
          position: 'absolute',
          top: '12px',
          bottom: '12px',
          left: '20px',
          width: '2px',
          backgroundColor: 'var(--border)',
          zIndex: 0,
        }}
      />

      {events.map((ev) => {
        let dotBg = 'var(--primary)';
        if (ev.type === 'create') dotBg = 'var(--danger)';
        if (ev.type === 'response') dotBg = 'var(--secondary)';
        if (ev.type === 'resolution') dotBg = 'var(--success)';

        return (
          <div key={ev.id} style={{ display: 'flex', gap: '16px', position: 'relative', zIndex: 1 }}>
            {/* Timeline Dot */}
            <div
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                backgroundColor: dotBg,
                border: '3px solid #FFFFFF',
                boxShadow: '0 0 0 1px var(--border)',
                marginTop: '4px',
                flexShrink: 0,
              }}
            />

            {/* Timeline Card */}
            <div
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '14px 16px',
                boxShadow: 'var(--shadow-xs)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text)' }}>
                    {ev.title}
                  </span>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    By <strong>{ev.actor}</strong> {ev.role ? `(${ev.role})` : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {formatDateTime(ev.date)}
                  </span>
                  {ev.badge && (
                    <div style={{ marginTop: '2px' }}>
                      <span className="badge badge-draft" style={{ fontSize: '0.6875rem' }}>
                        {ev.badge}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text)', whiteSpace: 'pre-wrap', lineHeight: 1.5, backgroundColor: 'var(--surface-subtle)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                {ev.content}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default DisputeTimeline;

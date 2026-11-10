import React, { useState } from 'react';
import { useCase } from '../../../app/providers/CaseContext';
import { usePersona } from '../../../app/providers/PersonaContext';
import { FlaskConical, Plus, CheckCircle2, Clock, AlertTriangle, TrendingUp, TrendingDown, Minus, Trash2 } from 'lucide-react';
import { InvestigationOrder } from '../../../domain/investigation';

export const InvestigationsTab: React.FC = () => {
  const { activeCase, requestInvestigation, recordInvestigationResult, deleteInvestigation } = useCase();
  const { currentPersona } = usePersona();
  const [selectedOrder, setSelectedOrder] = useState<InvestigationOrder | null>(activeCase.investigations[0] ?? null);

  const [showOrderModal, setShowOrderModal] = useState(false);
  const [newTestName, setNewTestName] = useState('');
  const [newPriority, setNewPriority] = useState<'Stat' | 'Urgent' | 'Routine'>('Urgent');
  const [newCategory, setNewCategory] = useState<'Laboratory' | 'Imaging' | 'Cardiovascular' | 'Microbiology'>('Laboratory');
  const [newIndication, setNewIndication] = useState('');

  // Result entry modal state
  const [showResultModal, setShowResultModal] = useState(false);
  const [resultOrder, setResultOrder] = useState<InvestigationOrder | null>(null);
  const [resultValue, setResultValue] = useState('');
  const [resultUnit, setResultUnit] = useState('');
  const [resultInterpretation, setResultInterpretation] = useState('Abnormal / Positive');
  const [resultRefRange, setResultRefRange] = useState('');
  const [resultStatus, setResultStatus] = useState<'Normal' | 'Borderline' | 'Abnormal' | 'Critical'>('Abnormal');
  const [resultNotes, setResultNotes] = useState('');

  const [pendingDeleteOrder, setPendingDeleteOrder] = useState<InvestigationOrder | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const completed = activeCase.investigations.filter((i) => i.status === 'Result available');
  const inProgress = activeCase.investigations.filter((i) => i.status !== 'Result available');

  const handleConfirmDeleteOrder = async () => {
    if (!pendingDeleteOrder) return;
    setIsDeleting(true);
    await deleteInvestigation(pendingDeleteOrder.id);
    setIsDeleting(false);

    if (selectedOrder?.id === pendingDeleteOrder.id) {
      const remaining = activeCase.investigations.filter((i) => i.id !== pendingDeleteOrder.id);
      setSelectedOrder(remaining[0] || null);
    }
    setPendingDeleteOrder(null);
  };

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestName) return;
    requestInvestigation(newTestName, newCategory, newPriority, newIndication);
    setShowOrderModal(false);
    setNewTestName('');
    setNewIndication('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
            Diagnostic Investigations & Laboratory Results
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Diagnostic orders with integrated microbiological reporting and explicit reasoning impact tracking.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {currentPersona.allowedActions.canRequestInvestigations && (
            <button onClick={() => setShowOrderModal(true)} className="btn btn-sm btn-primary">
              <Plus size={13} /> Order Investigation
            </button>
          )}
        </div>
      </div>

      {/* Main 2-Column Split: Orders List (Left) & Result Detail + Reasoning Impact (Right) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '16px' }}>
        {/* Left Column: Orders by Status */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* In-Progress Orders */}
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              padding: '16px',
            }}
          >
            <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 600, letterSpacing: '0.05em', marginBottom: '10px' }}>
              Pending & In-Progress ({inProgress.length})
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {inProgress.map((order) => {
                const isSelected = selectedOrder?.id === order.id;
                return (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    style={{
                      padding: '10px 12px',
                      background: isSelected ? 'var(--bg-subtle)' : 'var(--bg-subtle)',
                      border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{order.testName}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="badge badge-review" style={{ fontSize: '10px' }}>
                          {order.status}
                        </span>
                        <button
                          type="button"
                          title="Delete investigation order"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteOrder(order);
                          }}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: '3px',
                            borderRadius: '4px',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--status-danger)')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Requested by {order.requestedBy} ({order.requestedAt})
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Completed Orders */}
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              padding: '16px',
            }}
          >
            <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 600, letterSpacing: '0.05em', marginBottom: '10px' }}>
              Completed Results ({completed.length})
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {completed.map((order) => {
                const isSelected = selectedOrder?.id === order.id;
                return (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    style={{
                      padding: '10px 12px',
                      background: isSelected ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                      border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{order.testName}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="badge badge-verified" style={{ fontSize: '10px' }}>
                          Available
                        </span>
                        <button
                          type="button"
                          title="Delete investigation order"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteOrder(order);
                          }}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: '3px',
                            borderRadius: '4px',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--status-danger)')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      Verified by {order.result?.laboratoryPersonnel} at {order.result?.completedAt}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Selected Result Inspection & Impact on Reasoning */}
        <div>
          {selectedOrder ? (
            <div
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                padding: '20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
                    ORDER ID: {selectedOrder.id} · {selectedOrder.category}
                  </span>
                  <h3 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                    {selectedOrder.testName}
                  </h3>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '3px 8px',
                      borderRadius: '4px',
                      background: selectedOrder.status === 'Result available' ? 'var(--success-subtle)' : 'var(--warning-subtle)',
                      color: selectedOrder.status === 'Result available' ? 'var(--status-success)' : 'var(--status-warning)',
                    }}
                  >
                    {selectedOrder.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteOrder(selectedOrder)}
                    title="Delete this investigation"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      border: '1px solid var(--danger-border)',
                      background: 'var(--danger-subtle)',
                      color: 'var(--status-danger)',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'var(--status-danger)';
                      e.currentTarget.style.color = 'var(--bg-surface)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'var(--danger-subtle)';
                      e.currentTarget.style.color = 'var(--status-danger)';
                    }}
                  >
                    <Trash2 size={12} /> Delete Order
                  </button>
                </div>
              </div>

              {selectedOrder.result ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* Raw Lab Parameter Values */}
                  <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)', borderRadius: '6px', padding: '14px' }}>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '6px' }}>
                      Result Parameter
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {selectedOrder.result.value}
                    </div>
                    <div style={{ display: 'flex', gap: '16px', fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      <span><strong>Reference Range:</strong> {selectedOrder.result.referenceRange}</span>
                      <span><strong>Status:</strong> {selectedOrder.result.status}</span>
                    </div>
                  </div>

                  {/* Interpretation */}
                  <div>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}>
                      Laboratory Interpretation
                    </div>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {selectedOrder.result.interpretation}
                    </p>
                  </div>

                  {/* Impact on Nexus Reasoning (Section 23 - Crucial) */}
                  <div
                    style={{
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-medium)',
                      borderLeft: '4px solid var(--accent-primary)',
                      borderRadius: '4px',
                      padding: '14px',
                    }}
                  >
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--accent-primary)', fontWeight: 700, letterSpacing: '0.04em', marginBottom: '8px' }}>
                      Impact on Nexus Reasoning
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {selectedOrder.result.impactOnReasoning.map((imp, idx) => (
                        <div key={idx} style={{ fontSize: '12px', lineHeight: 1.4 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                            {imp.impact === 'Strengthened' ? (
                              <span style={{ color: 'var(--status-success)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                                <TrendingUp size={13} /> {imp.hypothesisTitle}: Strengthened
                              </span>
                            ) : imp.impact === 'Weakened' ? (
                              <span style={{ color: 'var(--status-danger)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                                <TrendingDown size={13} /> {imp.hypothesisTitle}: Weakened
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                                <Minus size={13} /> {imp.hypothesisTitle}: Unchanged
                              </span>
                            )}
                          </div>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginTop: '2px', paddingLeft: '16px' }}>
                            {imp.detail}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-subtle)', borderRadius: '6px' }}>
                  <Clock size={28} color="var(--text-muted)" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontSize: '13px', fontWeight: 600 }}>Investigation In Progress</div>
                  <div style={{ fontSize: '11px', marginTop: '4px', maxWidth: '340px', margin: '4px auto 14px' }}>
                    Results will automatically appear here with automated reasoning impact analysis upon laboratory sign-off.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResultOrder(selectedOrder);
                      setResultValue('');
                      setResultUnit('');
                      setResultRefRange('Normal');
                      setResultInterpretation('Consistent with clinical presentation.');
                      setResultStatus('Abnormal');
                      setResultNotes('');
                      setShowResultModal(true);
                    }}
                    className="btn btn-sm btn-primary"
                    style={{ margin: '0 auto' }}
                  >
                    <Plus size={12} /> Record Diagnostic Result
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* New Order Modal */}
      {showOrderModal && (
        <div className="modal-overlay" onClick={() => setShowOrderModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '14px' }}>
              Request Diagnostic Investigation
            </h3>

            <form onSubmit={handleOrderSubmit}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Test / Procedure Name
                </label>
                <input
                  type="text"
                  required
                  value={newTestName}
                  onChange={(e) => setNewTestName(e.target.value)}
                  placeholder="e.g. Transthoracic Echocardiogram (TTE), Serum Ferritin..."
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--border-medium)', fontSize: '12px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--border-medium)', fontSize: '12px' }}
                  >
                    <option value="Laboratory">Laboratory</option>
                    <option value="Microbiology">Microbiology</option>
                    <option value="Cardiovascular">Cardiovascular</option>
                    <option value="Imaging">Imaging</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Priority
                  </label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as any)}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--border-medium)', fontSize: '12px' }}
                  >
                    <option value="Stat">Stat (Immediate)</option>
                    <option value="Urgent">Urgent</option>
                    <option value="Routine">Routine</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Clinical Indication
                </label>
                <textarea
                  rows={2}
                  required
                  value={newIndication}
                  onChange={(e) => setNewIndication(e.target.value)}
                  placeholder="Clinical reason for request..."
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--border-medium)', fontSize: '12px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setShowOrderModal(false)} className="btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Diagnostic Result Modal */}
      {showResultModal && resultOrder && (
        <div className="modal-overlay" onClick={() => setShowResultModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ padding: '24px', maxWidth: '480px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
              Record Diagnostic Result
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              {resultOrder.testName} ({resultOrder.category})
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!resultValue.trim()) return;
                recordInvestigationResult(resultOrder.id, {
                  value: resultValue.trim(),
                  unit: resultUnit.trim() || undefined,
                  interpretation: resultInterpretation.trim() || 'Evaluated',
                  referenceRange: resultRefRange.trim() || undefined,
                  status: resultStatus,
                  notes: resultNotes.trim() || undefined,
                });
                setShowResultModal(false);
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Result Value *
                  </label>
                  <input
                    type="text"
                    required
                    value={resultValue}
                    onChange={(e) => setResultValue(e.target.value)}
                    placeholder="e.g. 2.4, Positive, Clear"
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--border-medium)', fontSize: '12px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Unit
                  </label>
                  <input
                    type="text"
                    value={resultUnit}
                    onChange={(e) => setResultUnit(e.target.value)}
                    placeholder="ng/mL, mg/dL..."
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--border-medium)', fontSize: '12px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Reference Range
                  </label>
                  <input
                    type="text"
                    value={resultRefRange}
                    onChange={(e) => setResultRefRange(e.target.value)}
                    placeholder="e.g. < 0.04, Negative"
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--border-medium)', fontSize: '12px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Status Classification
                  </label>
                  <select
                    value={resultStatus}
                    onChange={(e) => setResultStatus(e.target.value as any)}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--border-medium)', fontSize: '12px' }}
                  >
                    <option value="Normal">Normal</option>
                    <option value="Borderline">Borderline</option>
                    <option value="Abnormal">Abnormal / Elevated</option>
                    <option value="Critical">Critical Alert</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Clinical Interpretation *
                </label>
                <input
                  type="text"
                  required
                  value={resultInterpretation}
                  onChange={(e) => setResultInterpretation(e.target.value)}
                  placeholder="e.g. Elevation consistent with cardiac ischemia"
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--border-medium)', fontSize: '12px' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Clinical Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={resultNotes}
                  onChange={(e) => setResultNotes(e.target.value)}
                  placeholder="Technician or pathologist observations..."
                  style={{ width: '100%', padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--border-medium)', fontSize: '12px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setShowResultModal(false)} className="btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save & Validate Result
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Investigation Confirmation Modal */}
      {pendingDeleteOrder && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => setPendingDeleteOrder(null)}
        >
          <div
            style={{
              background: 'var(--bg-surface)',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '440px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Delete Investigation Order?
            </h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
              Are you sure you want to delete the order for <strong>{pendingDeleteOrder.testName}</strong>? This will remove the investigation and any associated laboratory reports.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setPendingDeleteOrder(null)}
                className="btn btn-sm"
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteOrder}
                className="btn btn-sm"
                style={{ background: 'var(--status-danger)', color: 'var(--bg-surface)', border: 'none' }}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Delete Investigation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


import React, { useEffect, useState } from 'react';
import { fetchAuditLog, AuditEntry } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';

const AuditLog: React.FC = () => {
  const [entries, setEntries] = useState<AuditEntry[]>([]);

  useEffect(() => {
    fetchAuditLog().then(setEntries).catch(console.error);
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-heading font-bold">Audit Trail</h1>
        <p className="text-muted-foreground text-sm mt-1">Complete history of all actions — no deletions allowed</p>
      </div>

      <Card className="glass-card">
        <CardContent className="p-5">
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No actions recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {entries.map(entry => (
                <div key={entry.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{entry.details}</p>
                    <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                      <span>By: {entry.performed_by}</span>
                      <span>{entry.entity_type.replace('_', ' ')}</span>
                      <span>{new Date(entry.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AuditLog;

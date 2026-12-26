import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles, X } from 'lucide-react';
import { parseTransactionWithAi } from '../api/client';
import type { Transaction, TransactionPayload, TransactionType } from '../types';

const CATEGORIES: Record<TransactionType, string[]> = {
  income: ['Gaji', 'Freelance', 'Bonus', 'Investasi', 'Hadiah', 'Lainnya'],
  expense: [
    'Makanan & Minuman',
    'Transportasi',
    'Tagihan & Utilitas',
    'Belanja',
    'Hiburan',
    'Kesehatan',
    'Pendidikan',
    'Lainnya',
  ],
};

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  onClose: () => void;
  onSave: (payload: TransactionPayload, editingId?: string) => Promise<void>;
}

export function TransactionModal({
  isOpen,
  editingTransaction,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Makanan & Minuman');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Human-in-the-loop AI draft state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDraftNotice, setAiDraftNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setAiPrompt('');
    setAiDraftNotice(null);

    if (editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmount(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setDate(editingTransaction.date.slice(0, 10));
      setNotes(editingTransaction.notes ?? '');
    } else {
      setType('expense');
      setTitle('');
      setAmount('');
      setCategory(CATEGORIES.expense[0]);
      setDate(new Date().toISOString().slice(0, 10));
      setNotes('');
    }
  }, [isOpen, editingTransaction]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (!CATEGORIES[nextType].includes(category)) {
      setCategory(CATEGORIES[nextType][0]);
    }
  };

  const handleAiGenerate = async () => {
    if (aiPrompt.trim().length < 3) {
      setError('Masukkan minimal 3 karakter untuk dianalisis AI.');
      return;
    }

    setError(null);
    setAiDraftNotice(null);
    setAiLoading(true);

    try {
      const draft = await parseTransactionWithAi(aiPrompt.trim());
      setType(draft.type);
      setTitle(draft.title);
      setAmount(draft.amount > 0 ? String(draft.amount) : '');
      setCategory(
        CATEGORIES[draft.type].includes(draft.category)
          ? draft.category
          : 'Lainnya',
      );
      setDate(draft.date);
      setNotes(draft.notes);

      setAiDraftNotice(
        draft.isFallback
          ? 'Draf AI menggunakan nilai fallback pada beberapa field. Silakan periksa & lengkapi sebelum menyimpan.'
          : 'Draf berhasil diisi oleh AI. Periksa kembali lalu klik Simpan Transaksi untuk menyimpan ke database.',
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memproses teks dengan layanan AI.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Nominal harus berupa angka lebih dari 0');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          amount: parsedAmount,
          type,
          category,
          date,
          notes: notes.trim() || undefined,
        },
        editingTransaction?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{editingTransaction ? 'Edit Transaksi' : 'Tambah Transaksi'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        {!editingTransaction && (
          <div className="ai-assistant-box">
            <div className="ai-assistant-header">
              <Sparkles size={15} />
              <span>Isi Draf Otomatis dengan AI</span>
            </div>
            <div className="ai-input-row">
              <input
                type="text"
                placeholder="Contoh: Beli kopi kenangan 28000 hari ini"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                maxLength={300}
              />
              <button
                type="button"
                className="btn-ai"
                onClick={handleAiGenerate}
                disabled={aiLoading}
              >
                {aiLoading ? 'Memproses...' : 'Buat Draf'}
              </button>
            </div>
            {aiDraftNotice && (
              <div className="alert-info" role="status">
                {aiDraftNotice}
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="type-toggle">
            <button
              type="button"
              className={`type-btn ${type === 'expense' ? 'active expense' : ''}`}
              onClick={() => handleTypeChange('expense')}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              className={`type-btn ${type === 'income' ? 'active income' : ''}`}
              onClick={() => handleTypeChange('income')}
            >
              Pemasukan
            </button>
          </div>

          <div className="form-group">
            <label htmlFor="tx-title">Judul Transaksi</label>
            <input
              id="tx-title"
              type="text"
              placeholder="Contoh: Makan siang / Gaji bulanan"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={120}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="tx-amount">Nominal (Rp)</label>
              <input
                id="tx-amount"
                type="number"
                min="1"
                step="any"
                placeholder="50000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="tx-date">Tanggal</label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="tx-category">Kategori</label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES[type].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="tx-notes">Catatan (opsional)</label>
            <textarea
              id="tx-notes"
              rows={2}
              placeholder="Tambahkan keterangan singkat..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Menyimpan...' : editingTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

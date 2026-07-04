import React, { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableOpacityProps,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { generatePDF } from 'react-native-html-to-pdf';
import { Alert } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

import {
  getAuditLogs,
  getAuditStats,
  getAuditFilterOptions,
  downloadAuditCSV,
  type AuditLog,
  type AuditStats,
} from '../../../api/auditService';

const DOWNLOAD_PATH =
  Platform.OS === 'android'
    ? RNFS.DownloadDirectoryPath
    : RNFS.DocumentDirectoryPath;

// ─── Constants ────────────────────────────────────────────────────────────────

const C = {
  green: '#16A34A',
  blue: '#2563EB',
  yellow: '#D97706',
  red: '#DC2626',
  purple: '#7C3AED',
  orange: '#EA580C',

  bg: '#F5F7FA',
  card: '#FFFFFF',
  card2: '#F8FAFC',

  border: '#E5E7EB',

  dim: '#6B7280',
  sub: '#64748B',
  text: '#111827',
} as const;

const LIMIT = 25;

// ─── Helpers (identical logic to web) ─────────────────────────────────────────

function getActionTone(action: string): { color: string; bg: string } {
  const a = action.toUpperCase();
  if (
    a.includes('DELETE') ||
    a.includes('REMOVE') ||
    a.includes('FAILED') ||
    a.includes('ERROR') ||
    a.includes('DENIED')
  ) {
    return { color: C.red, bg: 'rgba(255,82,82,0.12)' };
  }
  if (
    a.includes('CREATE') ||
    a.includes('ADD') ||
    a.includes('REGISTER') ||
    a.includes('SUCCESS') ||
    a.includes('LOGIN') ||
    a.includes('ASSIGN')
  ) {
    return { color: C.green, bg: 'rgba(0,230,118,0.12)' };
  }
  if (
    a.includes('UPDATE') ||
    a.includes('EDIT') ||
    a.includes('CHANGE') ||
    a.includes('PATCH') ||
    a.includes('RESOLVE') ||
    a.includes('ACKNOWLEDGE')
  ) {
    return { color: C.blue, bg: 'rgba(68,138,255,0.12)' };
  }
  if (
    a.includes('EXPORT') ||
    a.includes('DOWNLOAD') ||
    a.includes('GENERATE') ||
    a.includes('REPORT')
  ) {
    return { color: C.yellow, bg: 'rgba(255,179,0,0.12)' };
  }
  if (
    a.includes('LOGOUT') ||
    a.includes('VIEW') ||
    a.includes('READ') ||
    a.includes('GET')
  ) {
    return { color: C.purple, bg: 'rgba(171,71,188,0.12)' };
  }
  return { color: C.sub, bg: 'rgba(136,153,187,0.10)' };
}

function getModuleIcon(entity: string, size = 11, color = C.sub): ReactNode {
  const e = entity.toUpperCase();
  if (e.includes('DEVICE'))
    return <Ionicons name="device" size={size} color={color} />;
  if (e.includes('USER'))
    return <Ionicons name="user" size={size} color={color} />;
  if (e.includes('ALERT'))
    return <Ionicons name="bell" size={size} color={color} />;
  if (e.includes('REPORT'))
    return <Ionicons name="bar-chart-2" size={size} color={color} />;
  if (e.includes('SETTING'))
    return <Ionicons name="settings" size={size} color={color} />;
  if (e.includes('AUTH') || e.includes('LOGIN') || e.includes('SESSION'))
    return <Ionicons name="shield" size={size} color={color} />;
  return <Ionicons name="pulse-outline" size={size} color={color} />;
}

function isCritical(action: string): boolean {
  const a = action.toUpperCase();
  return (
    a.includes('DELETE') ||
    a.includes('REMOVE') ||
    a.includes('FAILED') ||
    a.includes('DENIED') ||
    a.includes('BLOCK') ||
    a.includes('LOCK')
  );
}

function formatAction(action: string): string {
  return action
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function defaultFrom(): string {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return d.toISOString().slice(0, 10);
}

function isFailed(action: string): boolean {
  const a = action.toUpperCase();
  return a.includes('FAILED') || a.includes('ERROR') || a.includes('DENIED');
}

// ─── Button (inlined) ───────────────────────────────────────────────────────

interface ButtonProps extends TouchableOpacityProps {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children?: ReactNode;
}

const BTN_SIZE_STYLES = {
  sm: { paddingHorizontal: 16, paddingVertical: 8, fontSize: 13 },
  md: { paddingHorizontal: 20, paddingVertical: 10, fontSize: 14 },
  lg: { paddingHorizontal: 24, paddingVertical: 12, fontSize: 16 },
};

const BTN_VARIANT_STYLES = {
  primary: { background: '#00E676', color: '#04110A' },
  secondary: { background: '#0C1426', color: '#E8F0FF' },
  ghost: { background: 'transparent', color: '#E8F0FF' },
};

function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  leftIcon,
  rightIcon,
  children,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const sizeStyle = BTN_SIZE_STYLES[size];
  const variantStyle = BTN_VARIANT_STYLES[variant];
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      disabled={isDisabled}
      style={[
        styles.btnBase,
        {
          paddingHorizontal: sizeStyle.paddingHorizontal,
          paddingVertical: sizeStyle.paddingVertical,
          backgroundColor: variantStyle.background,
          width: fullWidth ? '100%' : undefined,
          opacity: isDisabled ? 0.5 : 1,
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderColor: 'rgba(255,255,255,0.06)',
        },
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variantStyle.color} />
      ) : (
        leftIcon && <View style={styles.btnIcon}>{leftIcon}</View>
      )}
      {typeof children === 'string' ? (
        <Text
          style={{
            color: variantStyle.color,
            fontWeight: '600',
            fontSize: sizeStyle.fontSize,
          }}
        >
          {children}
        </Text>
      ) : (
        children
      )}
      {!loading && rightIcon && <View style={styles.btnIcon}>{rightIcon}</View>}
    </TouchableOpacity>
  );
}

// ─── StatCard (inlined) ─────────────────────────────────────────────────────

interface StatCardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtext?: string;
  subtextColor?: string;
  icon?: ReactNode;
  iconBg?: string;
  children?: ReactNode;
}

function StatCard({
  title,
  value,
  unit,
  subtext,
  subtextColor = '#8899BB',
  icon,
  iconBg,
  children,
}: StatCardProps) {
  return (
    <View style={styles.statCard}>
      <View style={styles.statHeaderRow}>
        <Text style={styles.statTitle}>{title}</Text>
        {icon && (
          <View
            style={[
              styles.statIconWrap,
              { backgroundColor: iconBg || 'rgba(0,230,118,0.1)' },
            ]}
          >
            {icon}
          </View>
        )}
      </View>
      <View>
        <View style={styles.statValueRow}>
          <Text style={styles.statValue}>{value}</Text>
          {unit && <Text style={styles.statUnit}>{unit}</Text>}
        </View>
        {subtext && (
          <Text style={[styles.statSubtext, { color: subtextColor }]}>
            {subtext}
          </Text>
        )}
      </View>
      {children}
    </View>
  );
}

// ─── Small building blocks ─────────────────────────────────────────────────────

function Card({ children, style }: { children: ReactNode; style?: any }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function ActionBadge({ action }: { action: string }) {
  const tone = getActionTone(action);
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
      <Text style={[styles.badgeText, { color: tone.color }]} numberOfLines={1}>
        {formatAction(action)}
      </Text>
    </View>
  );
}

function StatusBadge({ action }: { action: string }) {
  const failed = isFailed(action);
  return (
    <View
      style={[
        styles.badge,
        styles.statusBadge,
        {
          backgroundColor: failed
            ? 'rgba(255,82,82,0.12)'
            : 'rgba(0,230,118,0.12)',
        },
      ]}
    >
      {failed ? (
        <Ionicons name="close-circle" size={10} color={C.red} />
      ) : (
        <Ionicons name="checkmark-circle" size={10} color={C.green} />
      )}
      <Text style={[styles.badgeText, { color: failed ? C.red : C.green }]}>
        {failed ? 'Failed' : 'Success'}
      </Text>
    </View>
  );
}

function ModuleBadge({ entity }: { entity: string }) {
  return (
    <View style={styles.moduleBadge}>
      {getModuleIcon(entity)}
      <Text style={styles.moduleBadgeText}>{entity}</Text>
    </View>
  );
}

function ExportButton({
  icon,
  label,
  tone,
  onPress,
  loading = false,
}: {
  icon: ReactNode;
  label: string;
  tone: 'csv' | 'excel' | 'pdf';
  onPress: () => void;
  loading?: boolean;
}) {
  const tones = {
    csv: {
      color: C.blue,
      bg: '#DBEAFE',
      border: '#BFDBFE',
    },
    excel: {
      color: C.green,
      bg: '#DCFCE7',
      border: '#BBF7D0',
    },
    pdf: {
      color: C.red,
      bg: '#FEE2E2',
      border: '#FECACA',
    },
  }[tone];
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.75}
      style={[
        styles.exportBtn,
        {
          backgroundColor: tones.bg,
          borderColor: tones.border,
          opacity: loading ? 0.5 : 1,
        },
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={tones.color} /> : icon}
      <Text style={[styles.exportBtnText, { color: tones.color }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/** Simple bottom-sheet style picker used for Module / Action filters */
function SelectModal({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
  formatLabel,
}: {
  visible: boolean;
  title: string;
  options: string[];
  value: string;
  onSelect: (v: string) => void;
  onClose: () => void;
  formatLabel?: (v: string) => string;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.modalSheet} onPress={e => e.stopPropagation()}>
          <Text style={styles.modalTitle}>{title}</Text>
          <ScrollView style={{ maxHeight: 360 }}>
            <TouchableOpacity
              style={styles.modalOption}
              onPress={() => {
                onSelect('');
                onClose();
              }}
            >
              <Text
                style={[
                  styles.modalOptionText,
                  value === '' && { color: C.green },
                ]}
              >
                All
              </Text>
            </TouchableOpacity>
            {options.map(opt => (
              <TouchableOpacity
                key={opt}
                style={styles.modalOption}
                onPress={() => {
                  onSelect(opt);
                  onClose();
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    value === opt && { color: C.green },
                  ]}
                >
                  {formatLabel ? formatLabel(opt) : opt}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Export utilities ──────────────────────────────────────────────────────────

function buildExportRows(logs: AuditLog[]): Record<string, unknown>[] {
  return logs.map(log => ({
    Timestamp: formatDateTime(log.createdAt),
    User: log.user?.fullName ?? '—',
    Email: log.user?.email ?? '—',
    Role: log.user?.role ?? '—',
    Module: log.entity,
    Action: formatAction(log.action),
    'Entity ID': log.entityId,
    'IP Address': log.ipAddress ?? '—',
    Status: isFailed(log.action) ? 'Failed' : 'Success',
  }));
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function shareAsFile(
  content: string,
  fileName: string,
  mimeType: string,
) {
  const filePath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
  await RNFS.writeFile(filePath, content, 'utf8');
  await Share.open({
    url: `file://${filePath}`,
    type: mimeType,
    filename: fileName,
    failOnCancel: false,
  });
}

async function exportExcel(rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const html = `<table><thead><tr>${headers
    .map(h => `<th>${escapeHtml(h)}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .map(
      r =>
        `<tr>${headers.map(h => `<td>${escapeHtml(r[h])}</td>`).join('')}</tr>`,
    )
    .join('')}</tbody></table>`;
  const fileName = `audit-logs-${new Date().toISOString().slice(0, 10)}.xls`;

  const filePath = `${DOWNLOAD_PATH}/${fileName}`;

  await RNFS.writeFile(filePath, html, 'utf8');

  Alert.alert('Success', `Excel downloaded successfully.\n\n${filePath}`);
}

async function exportPdf(rows: Record<string, unknown>[]) {
  if (!rows.length) return;

  const headers = Object.keys(rows[0]);

  const html = `
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Arial; font-size: 11px; }
        h1 { font-size: 16px; margin-bottom: 12px; }
        table { width: 100%; border-collapse: collapse; }
        th, td {
          border: 1px solid #ccc;
          padding: 5px;
          text-align: left;
        }
        th {
          background: #f2f2f2;
        }
      </style>
    </head>
    <body>
      <h1>Audit Logs</h1>
      <table>
        <thead>
          <tr>
            ${headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              r =>
                `<tr>${headers
                  .map(h => `<td>${escapeHtml(r[h])}</td>`)
                  .join('')}</tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </body>
  </html>
  `;

  const fileName = `audit-logs-${new Date().toISOString().slice(0, 10)}`;

  const pdf = await generatePDF({
    html,
    fileName,
  });

  if (pdf.filePath) {
    await Share.open({
      url: `file://${pdf.filePath}`,
      type: 'application/pdf',
      filename: `${fileName}.pdf`,
      failOnCancel: false,
    });
  }
}
// Fixed column widths for the horizontally-scrolling table (mirrors the web <table>)
const COLS = [
  { key: 'ts', label: 'Timestamp', width: 130 },
  { key: 'user', label: 'User', width: 170 },
  { key: 'module', label: 'Module', width: 110 },
  { key: 'action', label: 'Action', width: 140 },
  { key: 'entityId', label: 'Entity ID', width: 120 },
  { key: 'ip', label: 'IP Address', width: 110 },
  { key: 'status', label: 'Status', width: 90 },
];
const TABLE_WIDTH = COLS.reduce((s, c) => s + c.width, 0);

// ─── Main Screen ────────────────────────────────────────────────────────────────

export default function AuditLogScreen() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [entityOptions, setEntityOptions] = useState<string[]>([]);
  const [actionOptions, setActionOptions] = useState<string[]>([]);

  const [logsLoading, setLogsLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [from, setFrom] = useState(defaultFrom());
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));

  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [fromPickerOpen, setFromPickerOpen] = useState(false);
  const [toPickerOpen, setToPickerOpen] = useState(false);

  // ── Data loaders ──────────────────────────────────────────────────────────

  const loadStats = async () => {
    try {
      setStatsLoading(true);
      const res = await getAuditStats();
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load audit stats:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  const loadFilterOptions = async () => {
    try {
      const res = await getAuditFilterOptions();
      setEntityOptions(res.data.entities ?? []);
      setActionOptions(res.data.actions ?? []);
    } catch (err) {
      console.error('Failed to load filter options:', err);
    }
  };

  const loadLogs = useCallback(
    async (pageNum = 1) => {
      try {
        setLogsLoading(true);
        const res = await getAuditLogs({
          page: pageNum,
          limit: LIMIT,
          search: search.trim() || undefined,
          entity: entityFilter || undefined,
          action: actionFilter || undefined,
          from: from || undefined,
          to: to || undefined,
        });
        setLogs(res.data.data ?? []);
        setTotal(res.data.total ?? 0);
        setTotalPages(res.data.totalPages ?? 1);
        setPage(pageNum);
      } catch (err) {
        console.error('Failed to load audit logs:', err);
      } finally {
        setLogsLoading(false);
      }
    },
    [search, entityFilter, actionFilter, from, to],
  );

  useEffect(() => {
    loadStats();
    loadFilterOptions();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadLogs(1), 300);
    return () => clearTimeout(timer);
  }, [loadLogs]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadStats(), loadLogs(page)]);
    setRefreshing(false);
  };

  // ── Export handlers ───────────────────────────────────────────────────────

  const handleExportCSV = async () => {
    try {
      setExportingCsv(true);
      await downloadAuditCSV({
        search: search.trim() || undefined,
        entity: entityFilter || undefined,
        action: actionFilter || undefined,
        from: from || undefined,
        to: to || undefined,
      });
    } catch (err) {
      console.error('CSV export failed:', err);
    } finally {
      setExportingCsv(false);
    }
  };

  const handleExportExcel = () => exportExcel(buildExportRows(logs));
  const handleExportPDF = () => exportPdf(buildExportRows(logs));

  // ── Derived data ──────────────────────────────────────────────────────────
  const criticalLogs = logs.filter(l => isCritical(l.action)).slice(0, 6);
  const timelineLogs = logs.slice(0, 10);
  const userLogs = logs
    .filter(
      l =>
        l.entity.toUpperCase().includes('USER') ||
        l.entity.toUpperCase().includes('AUTH'),
    )
    .slice(0, 6);
  const deviceLogs = logs
    .filter(l => l.entity.toUpperCase().includes('DEVICE'))
    .slice(0, 6);
  const alertLogs = logs
    .filter(l => l.entity.toUpperCase().includes('ALERT'))
    .slice(0, 6);

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.screenContent}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={C.green}
        />
      }
    >
      {/* ── Header ── */}
      <View style={styles.headerBlock}>
        <Text style={styles.h1}>Audit Logs</Text>
        <Text style={styles.headerSub}>
          Track all user actions, system events, and security activities
        </Text>
      </View>

      <View style={styles.headerActions}>
        <TouchableOpacity
          onPress={onRefresh}
          style={styles.refreshBtn}
          activeOpacity={0.75}
        >
          <Ionicons name="refresh" size={11} color={C.green} />
          <Text style={styles.refreshBtnText}>Refresh</Text>
        </TouchableOpacity>
        <ExportButton
          icon={<Ionicons name="download" size={12} color={C.blue} />}
          label="CSV"
          tone="csv"
          onPress={handleExportCSV}
          loading={exportingCsv}
        />
        <ExportButton
          icon={<Ionicons name="document-text" size={12} color={C.green} />}
          label="Excel"
          tone="excel"
          onPress={handleExportExcel}
        />
        <ExportButton
          icon={
            <Ionicons name="document-text-outline" size={12} color={C.red} />
          }
          label="PDF"
          tone="pdf"
          onPress={handleExportPDF}
        />
      </View>

      {/* ── Summary Cards (2x2 grid) ── */}
      <View style={styles.statGrid}>
        <StatCard
          title="Total Activities"
          value={
            statsLoading ? '—' : (stats?.totalActivities ?? 0).toLocaleString()
          }
          subtext="All time records"
          subtextColor={C.blue}
          icon={<Ionicons name="pulse-outline" size={13} color={C.blue} />}
          iconBg="rgba(68,138,255,0.12)"
        />
        <StatCard
          title="Today's Activities"
          value={statsLoading ? '—' : stats?.todayActivities ?? 0}
          subtext="Since midnight"
          subtextColor={C.green}
          icon={<Ionicons name="calendar" size={13} color={C.green} />}
          iconBg="rgba(0,230,118,0.12)"
        />
        <StatCard
          title="Active Users"
          value={statsLoading ? '—' : stats?.activeUsers ?? 0}
          subtext="Active today"
          subtextColor={C.yellow}
          icon={<Ionicons name="people" size={13} color={C.yellow} />}
          iconBg="rgba(255,179,0,0.12)"
        />
        <StatCard
          title="Failed Actions"
          value={statsLoading ? '—' : stats?.failedActions ?? 0}
          subtext="Requires attention"
          subtextColor={C.red}
          icon={<Ionicons name="triangle" size={13} color={C.red} />}
          iconBg="rgba(255,82,82,0.12)"
        />
      </View>

      {/* ── Search & Filters ── */}
      <Card>
        <View style={styles.searchWrap}>
          <Ionicons
            name="search"
            size={13}
            color={C.dim}
            style={styles.searchIcon}
          />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search user, module, action, entity ID..."
            placeholderTextColor={C.dim}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.filterRow}>
          <TouchableOpacity
            style={styles.selectBox}
            onPress={() => setModuleModalOpen(true)}
          >
            <Text style={styles.selectBoxText} numberOfLines={1}>
              {entityFilter || 'All Modules'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.selectBox}
            onPress={() => setActionModalOpen(true)}
          >
            <Text style={styles.selectBoxText} numberOfLines={1}>
              {actionFilter ? formatAction(actionFilter) : 'All Actions'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          <TouchableOpacity
            style={styles.dateBox}
            onPress={() => setFromPickerOpen(true)}
          >
            <Text style={styles.dateBoxText}>{from}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.dateBox}
            onPress={() => setToPickerOpen(true)}
          >
            <Text style={styles.dateBoxText}>{to}</Text>
          </TouchableOpacity>
        </View>

        <SelectModal
          visible={moduleModalOpen}
          title="Filter by Module"
          options={entityOptions}
          value={entityFilter}
          onSelect={setEntityFilter}
          onClose={() => setModuleModalOpen(false)}
        />
        <SelectModal
          visible={actionModalOpen}
          title="Filter by Action"
          options={actionOptions}
          value={actionFilter}
          onSelect={setActionFilter}
          onClose={() => setActionModalOpen(false)}
          formatLabel={formatAction}
        />
        {fromPickerOpen && (
          <DateTimePicker
            value={new Date(from)}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={(_, date) => {
              setFromPickerOpen(Platform.OS === 'ios');
              if (date) setFrom(date.toISOString().slice(0, 10));
            }}
          />
        )}
        {toPickerOpen && (
          <DateTimePicker
            value={new Date(to)}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={(_, date) => {
              setToPickerOpen(Platform.OS === 'ios');
              if (date) setTo(date.toISOString().slice(0, 10));
            }}
          />
        )}
      </Card>

      {/* ── Main Audit Table (horizontally scrollable) ── */}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={styles.tableHeaderRow}>
          <Text style={styles.cardTitle}>Audit Logs Table</Text>
          <Text style={styles.tableCount}>
            Showing {logs.length} of {total.toLocaleString()} records
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View style={{ width: TABLE_WIDTH }}>
            <View style={styles.tRow}>
              {COLS.map(c => (
                <Text
                  key={c.key}
                  style={[styles.tHeadCell, { width: c.width }]}
                >
                  {c.label}
                </Text>
              ))}
            </View>

            {logsLoading ? (
              <View style={styles.tableStateBlock}>
                <ActivityIndicator color={C.dim} />
                <Text style={styles.tableStateText}>Loading audit logs...</Text>
              </View>
            ) : logs.length === 0 ? (
              <View style={styles.tableStateBlock}>
                <Ionicons
                  name="file-text"
                  size={28}
                  color={C.dim}
                  style={{ opacity: 0.5 }}
                />
                <Text style={styles.tableStateText}>
                  No audit logs found for the selected filters
                </Text>
              </View>
            ) : (
              logs.map(log => (
                <View key={log.id} style={styles.tRow}>
                  <Text style={[styles.tCellSub, { width: COLS[0].width }]}>
                    {formatDateTime(log.createdAt)}
                  </Text>
                  <View style={{ width: COLS[1].width }}>
                    <Text style={styles.tCellUser} numberOfLines={1}>
                      {log.user?.fullName ?? '—'}
                    </Text>
                    <Text style={styles.tCellUserSub} numberOfLines={1}>
                      {log.user?.email ?? '—'}
                    </Text>
                  </View>
                  <View style={{ width: COLS[2].width }}>
                    <ModuleBadge entity={log.entity} />
                  </View>
                  <View style={{ width: COLS[3].width }}>
                    <ActionBadge action={log.action} />
                  </View>
                  <Text
                    style={[styles.tCellMono, { width: COLS[4].width }]}
                    numberOfLines={1}
                  >
                    {log.entityId
                      ? log.entityId.length > 14
                        ? `${log.entityId.slice(0, 14)}…`
                        : log.entityId
                      : '—'}
                  </Text>
                  <Text
                    style={[styles.tCellMono, { width: COLS[5].width }]}
                    numberOfLines={1}
                  >
                    {log.ipAddress ?? '—'}
                  </Text>
                  <View style={{ width: COLS[6].width }}>
                    <StatusBadge action={log.action} />
                  </View>
                </View>
              ))
            )}
          </View>
        </ScrollView>

        {/* Pagination */}
        <View style={styles.pagination}>
          <Button
            variant="secondary"
            size="sm"
            disabled={page === 1 || logsLoading}
            onPress={() => loadLogs(page - 1)}
          >
            ← Prev
          </Button>
          <Text style={styles.pageInfo}>
            Page {page} of {totalPages}
          </Text>
          <Button
            variant="secondary"
            size="sm"
            disabled={page === totalPages || logsLoading}
            onPress={() => loadLogs(page + 1)}
          >
            Next →
          </Button>
        </View>
      </Card>

      {/* ── Critical Events ── */}
      <Card>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.cardTitle}>Critical Events</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>
              {criticalLogs.length} shown
            </Text>
          </View>
        </View>

        {criticalLogs.length === 0 ? (
          <View style={styles.emptyBlock}>
            <Ionicons
              name="checkmark-circle"
              size={28}
              color={C.green}
              style={{ opacity: 0.6 }}
            />
            <Text style={styles.emptyText}>No critical events found</Text>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {criticalLogs.map(log => (
              <View key={log.id} style={styles.criticalRow}>
                <Ionicons
                  name="alert-triangle"
                  size={13}
                  color={C.red}
                  style={{ marginTop: 2 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.criticalTitle}>
                    {formatAction(log.action)}
                  </Text>
                  <Text style={styles.criticalSub}>
                    <Text style={{ color: C.text, fontWeight: '600' }}>
                      {log.user?.fullName ?? 'Unknown'}
                    </Text>
                    {'  ·  '}
                    {log.entity}
                    {'  ·  '}
                    {formatDateTime(log.createdAt)}
                  </Text>
                </View>
                <StatusBadge action={log.action} />
              </View>
            ))}
          </View>
        )}
      </Card>

      {/* ── Activity Timeline ── */}
      <Card>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.cardTitle}>Activity Timeline</Text>
          <Text style={styles.tableCount}>
            Recent {timelineLogs.length} events
          </Text>
        </View>

        {timelineLogs.length === 0 ? (
          <View style={styles.emptyBlock}>
            <Ionicons
              name="clock"
              size={28}
              color={C.dim}
              style={{ opacity: 0.6 }}
            />
            <Text style={styles.emptyText}>No recent activity</Text>
          </View>
        ) : (
          <View style={{ gap: 16 }}>
            {timelineLogs.map(log => {
              const tone = getActionTone(log.action);
              return (
                <View key={log.id} style={styles.timelineRow}>
                  <View
                    style={[
                      styles.timelineDot,
                      { backgroundColor: tone.color },
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.timelineUser}>
                      {log.user?.fullName ?? 'System'}
                    </Text>
                    <Text style={styles.timelineMeta}>
                      <Text style={{ color: tone.color }}>
                        {formatAction(log.action)}
                      </Text>
                      {'  ·  '}
                      {log.entity}
                    </Text>
                  </View>
                  <Text style={styles.timelineTime}>
                    {formatTime(log.createdAt)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      {/* ── User / Device / Alert summaries ── */}
      <SummaryCard
        title="User Activity"
        logs={userLogs}
        emptyText="No user activity in current view"
        renderIcon={log => (
          <View
            style={[
              styles.dotSmall,
              { backgroundColor: getActionTone(log.action).color },
            ]}
          />
        )}
        primary={log => log.user?.fullName ?? '—'}
        secondary={log => formatAction(log.action)}
      />
      <SummaryCard
        title="Device Activity"
        logs={deviceLogs}
        emptyText="No device activity in current view"
        renderIcon={() => <Ionicons name="database" size={11} color={C.blue} />}
        primary={log => formatAction(log.action)}
        secondary={log => log.user?.fullName ?? '—'}
      />
      <SummaryCard
        title="Alert Activity"
        logs={alertLogs}
        emptyText="No alert activity in current view"
        renderIcon={() => (
          <Ionicons name="notifications-outline" size={11} color={C.yellow} />
        )}
        primary={log => formatAction(log.action)}
        secondary={log => log.user?.fullName ?? '—'}
      />
    </ScrollView>
  );
}

// ─── Reusable summary list card (User/Device/Alert Activity) ──────────────────

function SummaryCard({
  title,
  logs,
  emptyText,
  renderIcon,
  primary,
  secondary,
}: {
  title: string;
  logs: AuditLog[];
  emptyText: string;
  renderIcon: (log: AuditLog) => ReactNode;
  primary: (log: AuditLog) => string;
  secondary: (log: AuditLog) => string;
}) {
  return (
    <Card>
      <Text style={styles.cardTitle}>{title}</Text>
      <View style={{ gap: 8, marginTop: 12 }}>
        {logs.length === 0 ? (
          <Text style={styles.emptyTextSmall}>{emptyText}</Text>
        ) : (
          logs.map(log => (
            <View key={log.id} style={styles.summaryRow}>
              {renderIcon(log)}
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryPrimary} numberOfLines={1}>
                  {primary(log)}
                </Text>
                <Text style={styles.summarySecondary} numberOfLines={1}>
                  {secondary(log)}
                </Text>
              </View>
              <Text style={styles.summaryTime}>
                {formatTime(log.createdAt)}
              </Text>
            </View>
          ))
        )}
      </View>
    </Card>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  screenContent: { padding: 16, gap: 16, paddingBottom: 40 },

  headerBlock: { gap: 2 },
  h1: { fontSize: 24, fontWeight: '700', color: C.text },
  headerSub: { fontSize: 13, color: C.sub },

  headerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  refreshBtnText: { fontSize: 12, fontWeight: '600', color: C.green },

  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  exportBtnText: { fontSize: 12, fontWeight: '600' },

  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },

  card: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    padding: 16,

    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    elevation: 3,
  },
  searchWrap: { position: 'relative', justifyContent: 'center' },
  searchIcon: { position: 'absolute', left: 12, zIndex: 1 },
  searchInput: {
    height: 42,
    borderRadius: 10,
    paddingLeft: 34,
    paddingRight: 12,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    color: C.text,
  },
  filterRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  selectBox: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  selectBoxText: { fontSize: 13, color: C.text },
  dateBox: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  dateBoxText: { fontSize: 12, color: C.text },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: C.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: C.text,
  },
  modalOption: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  modalOptionText: { fontSize: 14, color: C.text },

  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: C.text,
  },
  tableCount: { fontSize: 11, color: C.sub },

  tRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tHeadCell: {
    fontSize: 11,
    fontWeight: '600',
    color: C.dim,
    textTransform: 'uppercase',
  },
  tCellSub: { fontSize: 11, color: C.sub },
  tCellUser: {
    fontSize: 13,
    fontWeight: '600',
    color: C.text,
  },
  tCellUserSub: { fontSize: 11, color: C.dim, marginTop: 2 },
  tCellMono: {
    fontSize: 11,
    color: C.dim,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }),
  },

  tableStateBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 40,
  },
  tableStateText: { fontSize: 13, color: C.sub },

  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  pageInfo: { fontSize: 11, color: C.sub },

  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,82,82,0.12)',
  },
  countPillText: { fontSize: 11, color: C.red, fontWeight: '600' },

  emptyBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 32,
  },
  emptyText: { fontSize: 13, color: C.sub },
  emptyTextSmall: {
    fontSize: 12,
    color: C.sub,
    textAlign: 'center',
    paddingVertical: 12,
  },

  criticalRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  criticalTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
  },
  criticalSub: { fontSize: 11, color: C.sub, marginTop: 2 },

  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  timelineUser: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
  },
  timelineMeta: { fontSize: 11, color: C.sub, marginTop: 2 },
  timelineTime: { fontSize: 11, color: C.dim },

  badge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 10, fontWeight: '700' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },

  moduleBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  moduleBadgeText: { fontSize: 11, color: C.sub },

  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryPrimary: {
    fontSize: 12,
    fontWeight: '600',
    color: C.text,
  },
  summarySecondary: { fontSize: 11, color: C.sub, marginTop: 1 },
  summaryTime: { fontSize: 11, color: C.dim },
  dotSmall: { width: 8, height: 8, borderRadius: 4 },

  // Button styles (inlined)
  btnBase: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    gap: 8,
  },
  btnIcon: { marginHorizontal: 2 },

  // StatCard styles (inlined)
  statCard: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    padding: 16,
    gap: 10,
    flex: 1,
    minWidth: '47%',
  },
  statHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statTitle: { fontSize: 12, fontWeight: '500', color: C.sub },
  statIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValueRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    color: C.text,
  },
  statUnit: { fontSize: 13, fontWeight: '500', color: C.sub, paddingBottom: 2 },
  statSubtext: { fontSize: 11, marginTop: 4 },
});

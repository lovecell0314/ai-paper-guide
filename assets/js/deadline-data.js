// Each edition/track/round has a stable id. Dates are in the timezone in which
// the organizer announced them. Use UTC only when the source actually does.
(() => {
  const checked = '2026-12-09';
  const aoe = (id, venue, edition, track, source, dates) => ({
    id, venue, edition, track, source, checked,
    events: dates.map(([label, date]) => ({
      label, date: date + ' 23:59 AoE', time: date + 'T23:59:00-12:00'
    }))
  });
  const pending = (venue, edition, track, source) => ({
    id: venue + '-pending-' + (edition || 'next'), venue, edition, track, source, checked, events: []
  });
  const kddSource = 'https://kdd2027.kdd.org/research-track-call-for-papers/';
  window.paperDeadlines = [
    aoe('acl-2027', 'acl', 2027, '主会 · ARR', 'https://2027.aclweb.org/calls/main/', [
      ['ARR 投稿', '2027-01-04']
    ]),
    aoe('ijcai-2027', 'ijcai', 2027, '主会', 'https://2027.ijcai.org/ijcai-2027-call-for-papers-main-track/', [
      ['摘要注册', '2027-01-04'], ['全文提交', '2027-01-11']
    ]),
    aoe('icml-2027', 'icml', 2027, '主会', 'https://icml.cc/Conferences/2027/Dates', [
      ['摘要注册', '2027-01-14'], ['全文提交', '2027-01-22']
    ]),
    aoe('kdd-2027-2', 'kdd', 2027, 'Research Track · 第 2 轮', kddSource, [
      ['摘要注册', '2027-01-18'], ['全文提交', '2027-01-25']
    ]),
    aoe('kdd-2027-1', 'kdd', 2027, 'Research Track · 第 1 轮', kddSource, [
      ['摘要注册', '2026-07-19'], ['全文提交', '2026-07-26']
    ]),
    aoe('colt-2027', 'colt', 2027, '主会', 'https://www.learningtheory.org/colt2027/cfp.html', [
      ['全文提交', '2027-01-29']
    ]),
    aoe('cvpr-2027', 'cvpr', 2027, '主会', 'https://cvpr.thecvf.com/Conferences/2027/Dates', [
      ['论文登记', '2026-11-10'], ['全文提交', '2026-11-16'], ['补充材料', '2026-11-23']
    ]),
    aoe('iclr-2027', 'iclr', 2027, '主会', 'https://iclr.cc/Conferences/2027/Dates', [
      ['摘要注册', '2026-09-18'], ['全文提交', '2026-09-25']
    ]),
    aoe('aistats-2027', 'aistats', 2027, '主会', 'https://virtual.aistats.org/Conferences/2027/CallForPapers', [
      ['摘要注册', '2026-09-29'], ['全文提交', '2026-10-06']
    ]),
    aoe('aaai-2027', 'aaai', 2027, '主会', 'https://aaai.org/conference/aaai/aaai-27/areas-and-topics/', [
      ['摘要注册', '2026-07-21'], ['全文提交', '2026-07-28']
    ]),
    aoe('neurips-2026', 'neurips', 2026, '主会', 'https://neurips.cc/Conferences/2026/Dates', [
      ['摘要注册', '2026-05-04'], ['全文提交', '2026-05-06']
    ]),
    aoe('emnlp-2026', 'emnlp', 2026, '主会 · ARR', 'https://2026.emnlp.org/calls/main_conference_papers/', [
      ['ARR 投稿', '2026-05-25'], ['提交至 EMNLP（Commitment）', '2026-08-02']
    ]),
    {
      id: 'eccv-2026', venue: 'eccv', edition: 2026, track: '主会',
      source: 'https://eccv.ecva.net/Conferences/2026/Dates', checked,
      events: [
        { label: '论文登记', date: '2026-02-26 22:00 UTC', time: '2026-02-26T22:00:00Z' },
        { label: '全文提交', date: '2026-03-05 22:00 UTC', time: '2026-03-05T22:00:00Z' }
      ]
    },
    pending('iccv', 2027, '主会 · 通常逢奇数年举办', 'https://iccv.thecvf.com/Conferences/2027'),
    pending('eccv', null, '主会 · 通常逢偶数年举办', 'https://eccv.ecva.net/'),
    pending('neurips', null, '主会', 'https://neurips.cc/'),
    pending('emnlp', null, '主会', 'https://www.aclweb.org/portal/'),
    pending('aaai', null, '主会', 'https://aaai.org/conference/aaai/'),
    pending('aistats', null, '主会', 'https://aistats.org/'),
    pending('iclr', null, '主会', 'https://iclr.cc/'),
    pending('cvpr', null, '主会', 'https://cvpr.thecvf.com/')
  ];
})();

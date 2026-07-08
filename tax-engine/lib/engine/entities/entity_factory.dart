import 'entity_base.dart';
import 's_corp.dart';
import 'c_corp.dart';
import 'partnership.dart';
import 'sole_prop.dart';
import '../../models/models.dart';

EntityEngine createEntityEngine(Entity entity, int taxYear) {
  switch (entity.entityType) {
    case 's_corporation':
      return SCorpEngine(entity, taxYear);
    case 'c_corporation':
      return CCorpEngine(entity, taxYear);
    case 'partnership':
    case 'llc':
      return PartnershipEngine(entity, taxYear);
    case 'sole_proprietorship':
      return SoleProprietorshipEngine(entity, taxYear);
    default:
      throw ArgumentError('Unknown entity type: ${entity.entityType}');
  }
}
